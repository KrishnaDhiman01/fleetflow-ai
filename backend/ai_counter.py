import time
import threading
import argparse
from collections import deque

import cv2
import requests
from ultralytics import YOLO

# =============================================================================
# CONFIGURATION  —  Sirf yahan se tune karo, baaki mat chhuo
# =============================================================================

FIREBASE_DB_ROOT = "https://instaroute-d3845-default-rtdb.firebaseio.com/fleetflow/buses"
DEFAULT_BUS_ID = "BUS-9"

# Vertical gate line ka X position (pixels from left edge).
# Camera 640px wide hai toh 320 = middle. Apne door ke hisaab se adjust karo.
LINE_X = 320

# Kitne pixels ka "dead zone" line ke dono taraf.
# Is zone mein centroid ho toh crossing confirm nahi hogi — jitter se bachata hai.
DEAD_ZONE = 20  # LINE_X - DEAD_ZONE se LINE_X + DEAD_ZONE tak ka area ignore hoga

# Ek crossing ke baad kitne seconds tak dobaara count nahi hoga (same ID).
CROSS_COOLDOWN = 3.0

# Crossing confirm karne ke liye kitne consecutive frames chahiye ek direction mein.
# 2 = fast but sensitive | 3 = balanced | 4 = slow but very accurate
CONFIRM_FRAMES = 3

# Kitne frames ki centroid history rakhni hai per track ID.
HISTORY_LENGTH = 10

# Firebase update interval (seconds)
UPDATE_INTERVAL = 3.0

# Gate line flash duration (seconds)
FLASH_DURATION = 0.5

# YOLOv8 model — 'yolov8s.pt' is more accurate than 'yolov8n.pt' for door cameras.
# First run pe automatically download hoga.
MODEL_NAME = "yolov8s.pt"

# Detection confidence threshold — kam karo toh zyada detect hoga (but more false positives)
CONFIDENCE = 0.4

# =============================================================================
# FIREBASE (background thread — video loop kabhi freeze nahi hoga)
# =============================================================================

def build_firebase_url(bus_id: str) -> str:
    return f"{FIREBASE_DB_ROOT}/{bus_id}.json"


def push_to_firebase(firebase_url: str, payload: dict) -> None:
    try:
        r = requests.patch(
            firebase_url,
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=10,
        )
        if r.status_code == 200:
            print(
                f"[FIREBASE ✓] Occ={payload['occupied']} "
                f"| In={payload['total_in']} | Out={payload['total_out']}"
            )
        else:
            print(f"[FIREBASE ✗] HTTP {r.status_code}: {r.text[:150]}")
    except Exception as e:
        print(f"[FIREBASE ✗] {e}")


def async_push(firebase_url: str, payload: dict) -> None:
    threading.Thread(target=push_to_firebase, args=(firebase_url, payload), daemon=True).start()


# =============================================================================
# CROSSING DETECTOR CLASS  —  Per-track state machine
# =============================================================================

class CrossingDetector:
    """
    Tracks each person's position relative to the vertical gate line.
    Uses a confirmed-frames buffer to avoid jitter-based false counts.

    State machine per track ID:
        NONE  →  LEFT_APPROACH  →  [confirm frames]  →  RIGHT  (IN counted)
        NONE  →  RIGHT_APPROACH →  [confirm frames]  →  LEFT   (OUT counted)
    """

    def __init__(self):
        # track_id -> deque of 'L' / 'R' / 'Z' (zone) side labels
        self.side_history: dict[int, deque] = {}
        # track_id -> last confirmed side ('L' or 'R')
        self.confirmed_side: dict[int, str] = {}
        # track_id -> timestamp of last crossing event
        self.last_cross_time: dict[int, float] = {}

    def prune(self, active_ids: set) -> None:
        """Remove data for track IDs no longer in the frame."""
        for d in (self.side_history, self.confirmed_side, self.last_cross_time):
            stale = [k for k in d if k not in active_ids]
            for k in stale:
                del d[k]

    def update(self, track_id: int, cx: float) -> str | None:
        """
        Feed the current centroid X for a track ID.
        Returns:
            'IN'  — person crossed LEFT → RIGHT (boarded)
            'OUT' — person crossed RIGHT → LEFT (alighted)
            None  — no crossing event this frame
        """
        now = time.time()

        # Determine which side of the line this centroid is on
        if cx < LINE_X - DEAD_ZONE:
            side = 'L'
        elif cx > LINE_X + DEAD_ZONE:
            side = 'R'
        else:
            side = 'Z'   # inside dead zone — ignore

        # Initialise history
        if track_id not in self.side_history:
            self.side_history[track_id] = deque(maxlen=HISTORY_LENGTH)
            self.confirmed_side[track_id] = side if side != 'Z' else 'L'

        self.side_history[track_id].append(side)

        # Skip if we're inside the dead zone
        if side == 'Z':
            return None

        # Count how many of the last CONFIRM_FRAMES entries are this side
        recent = [s for s in list(self.side_history[track_id])[-CONFIRM_FRAMES:] if s != 'Z']
        if len(recent) < CONFIRM_FRAMES:
            return None   # not enough data yet

        # All recent non-zone frames must agree on the same side
        if len(set(recent)) != 1:
            return None   # still oscillating, not confirmed

        new_confirmed = recent[0]
        old_confirmed = self.confirmed_side.get(track_id, new_confirmed)

        # Has the confirmed side actually changed?
        if new_confirmed == old_confirmed:
            return None

        # Cooldown check — prevent double-count for same person
        if now - self.last_cross_time.get(track_id, 0) < CROSS_COOLDOWN:
            return None

        # Confirmed crossing!
        self.confirmed_side[track_id] = new_confirmed
        self.last_cross_time[track_id] = now

        # L → R  =  entered bus (IN)
        if old_confirmed == 'L' and new_confirmed == 'R':
            return 'IN'
        # R → L  =  exited bus (OUT)
        if old_confirmed == 'R' and new_confirmed == 'L':
            return 'OUT'

        return None


# =============================================================================
# MAIN
# =============================================================================

def normalize_bus_id(raw: str) -> str:
    value = raw.strip().upper()
    return value if value.startswith("BUS-") else f"BUS-{value}"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="InstaRoute AI passenger counter")
    parser.add_argument(
        "--bus",
        default=DEFAULT_BUS_ID,
        help="Bus ID to update in Firebase, e.g. BUS-9 or 9",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    bus_id = normalize_bus_id(args.bus)
    firebase_url = build_firebase_url(bus_id)

    print(f"🚌 Firebase bus target: {bus_id}")
    print(f"🚀 Loading {MODEL_NAME}... (first run downloads ~22MB)")
    model = YOLO(MODEL_NAME)

    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("[ERROR] Camera nahi khuli. Check connection.")
        return

    # Set higher resolution if camera supports it
    cap.set(cv2.CAP_PROP_FRAME_WIDTH,  640)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)

    frame_width  = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))  or 640
    frame_height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)) or 480
    print(f"✅ Camera ready ({frame_width}×{frame_height}). 'q' dabao band karne ke liye.")

    # --- State ---
    passengers_in     = 0
    passengers_out    = 0
    current_occupancy = 0

    detector = CrossingDetector()

    line_color     = (0, 255, 0)
    flash_time     = 0.0
    last_fb_update = time.time()

    while True:
        ret, frame = cap.read()
        if not ret:
            time.sleep(0.02)
            continue

        now = time.time()

        if now - flash_time > FLASH_DURATION:
            line_color = (0, 255, 0)   # back to green

        # --- YOLOv8 tracking (ByteTrack, persons only) ---
        results = model.track(
            frame,
            persist=True,
            classes=[0],          # 0 = person
            conf=CONFIDENCE,
            verbose=False,
        )

        if results[0].boxes.id is not None:
            boxes     = results[0].boxes.xyxy.cpu()
            track_ids = results[0].boxes.id.int().cpu().tolist()
            active_ids = set(track_ids)

            # Prune dead tracks
            detector.prune(active_ids)

            for box, track_id in zip(boxes, track_ids):
                x1, y1, x2, y2 = box

                # Use FOOT POINT (bottom-center) instead of centroid.
                # Door camera se yeh zyada stable hota hai — shoes/feet
                # line ke paas hote hain, torso nahi.
                foot_x = float((x1 + x2) / 2)
                foot_y = float(y2)           # bottom of bounding box

                event = detector.update(track_id, foot_x)

                if event == 'IN':
                    passengers_in     += 1
                    current_occupancy += 1
                    line_color  = (0, 0, 255)
                    flash_time  = now
                    print(f"  ➡️  IN  | ID {track_id:>3} | Occupancy: {current_occupancy}")

                elif event == 'OUT':
                    passengers_out    += 1
                    current_occupancy  = max(0, current_occupancy - 1)
                    line_color  = (0, 0, 255)
                    flash_time  = now
                    print(f"  ⬅️  OUT | ID {track_id:>3} | Occupancy: {current_occupancy}")

                # Draw bounding box
                cv2.rectangle(
                    frame,
                    (int(x1), int(y1)), (int(x2), int(y2)),
                    (255, 165, 0), 2,
                )
                # Foot point marker
                cv2.circle(frame, (int(foot_x), int(foot_y)), 5, (0, 255, 255), -1)
                # Track ID label
                cv2.putText(
                    frame, f"ID:{track_id}",
                    (int(x1), max(0, int(y1) - 10)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 165, 0), 2,
                )

        # --- Firebase Push ---
        if now - last_fb_update >= UPDATE_INTERVAL:
            last_fb_update = now   # reset before thread so error can't tight-loop
            async_push(firebase_url, {
                "occupied":    current_occupancy,
                "total_in":    passengers_in,
                "total_out":   passengers_out,
                "manualOffline": False,
                "lastUpdated": int(now * 1000),
            })

        # --- Draw Gate Line (vertical) ---
        # Dead zone area (semi-transparent yellow band)
        overlay = frame.copy()
        cv2.rectangle(
            overlay,
            (LINE_X - DEAD_ZONE, 0),
            (LINE_X + DEAD_ZONE, frame_height),
            (0, 255, 255), -1,
        )
        cv2.addWeighted(overlay, 0.15, frame, 0.85, 0, frame)

        # Main gate line
        cv2.line(frame, (LINE_X, 0), (LINE_X, frame_height), line_color, 3)

        # Direction labels
        cv2.putText(frame, "OUT",  (LINE_X - 80, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 255),   2)
        cv2.putText(frame, "IN",   (LINE_X + 20, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0),   2)

        # --- HUD Stats ---
        cv2.putText(frame, f"IN:  {passengers_in}",           (15, 60),  cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 255, 0),   2)
        cv2.putText(frame, f"OUT: {passengers_out}",          (15, 100), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 0, 255),   2)
        cv2.putText(frame, f"OCC: {current_occupancy}",       (15, 140), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (255, 255, 0), 2)

        cv2.imshow("InstaRoute AI Gateway — v2", frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()
    print("👋 Tracker band ho gaya.")


if __name__ == "__main__":
    main()
