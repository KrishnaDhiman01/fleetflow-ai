import time
import cv2
import requests
from ultralytics import YOLO

# FIREBASE_URL points to BUS-2847 from our mock database updates.
FIREBASE_URL = "https://instaroute-d3845-default-rtdb.firebaseio.com/fleetflow/buses/BUS-2847.json"

last_update_time = time.time()
UPDATE_INTERVAL = 3.0

print("🚀 Loading AI Model... Please wait.")
model = YOLO("yolov8n.pt")

cap = cv2.VideoCapture(0)
print("✅ AI Camera Started. Press 'q' to stop.")

# --- VIRTUAL GATE CONFIGURATION ---
# Adjust 'line_y' based on your camera angle. 
# Default is 240, roughly the middle of a standard 640x480 webcam feed.
# If your camera is mounted above looking down, you might prefer a vertical line:
# Just swap 'line_y' logic for 'line_x' in the tracking code block.
line_y = 240  

# Tracking State
passengers_in = 0
passengers_out = 0
current_occupancy = 0

# Dictionary to store previous centroid positions using the track ID
# Format: { track_id: (cx, cy) }
track_history = {}

# Visual indicator variables
line_color = (0, 255, 0) # Green normally
flash_time = 0
FLASH_DURATION = 0.5 

while True:
    ret, frame = cap.read()
    if not ret:
        break

    # Re-calculate width for line drawing in case frame size changes/adapts
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    if width == 0:
        width = 640 # failsafe
    
    # Reset line color back to green if the time elapsed since the last flash is past the duration
    if time.time() - flash_time > FLASH_DURATION:
        line_color = (0, 255, 0)

    # Use model.track() for Object Tracking (ByteTrack is default in Ultralytics)
    # classes=[0] ensures we only track persons, filtering out background objects.
    results = model.track(frame, persist=True, classes=[0], verbose=False) 

    # Check if any objects with tracking IDs were detected
    if results[0].boxes.id is not None:
        boxes = results[0].boxes.xyxy.cpu()
        track_ids = results[0].boxes.id.int().cpu().tolist()

        for box, track_id in zip(boxes, track_ids):
            x1, y1, x2, y2 = box
            
            # Calculate object centroid
            cx = (x1 + x2) / 2
            cy = (y1 + y2) / 2

            # Check for line crossing if we have history for this ID
            if track_id in track_history:
                prev_cx, prev_cy = track_history[track_id]

                # Crossing DOWN through the line (Assumed IN relative to camera angle)
                if prev_cy < line_y and cy >= line_y:
                    passengers_in += 1
                    current_occupancy += 1
                    line_color = (0, 0, 255) # Red flash
                    flash_time = time.time()
                
                # Crossing UP through the line (Assumed OUT relative to camera angle)
                elif prev_cy > line_y and cy <= line_y:
                    passengers_out += 1
                    # Ensure occupancy never drops below zero!
                    current_occupancy = max(0, current_occupancy - 1)
                    line_color = (0, 0, 255) # Red flash
                    flash_time = time.time()

            # Update the coordinate history for next frame
            track_history[track_id] = (cx, cy)
            
            # Draw Bounding Box and Track ID for debugging/visuals
            cv2.rectangle(frame, (int(x1), int(y1)), (int(x2), int(y2)), (255, 0, 0), 2)
            cv2.putText(frame, f"ID: {track_id}", (int(x1), max(0, int(y1) - 10)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 0, 0), 2)

    # --- FIREBASE PUSH LOGIC ---
    current_time = time.time()
    if current_time - last_update_time >= UPDATE_INTERVAL:
        payload = {
            "occupied": current_occupancy,
            "total_in": passengers_in,
            "total_out": passengers_out,
            # Push lastUpdated (ms) so the frontend "Connection Lost" logic works with real hardware!
            "lastUpdated": int(time.time() * 1000) 
        }
        try:
            response = requests.patch(
                FIREBASE_URL,
                json=payload,
                headers={"Content-Type": "application/json"},
                timeout=10,
            )
            if response.status_code == 200:
                print(f"[SUCCESS] Firebase updated: Occ {current_occupancy} | In {passengers_in} | Out {passengers_out}")
            else:
                print(f"[WARN] Firebase HTTP {response.status_code}: {response.text[:200]}")
            last_update_time = current_time
        except Exception as e:
            print("[ERROR] Firebase update failed:", e)

    # --- VISUAL OVERLAYS ---
    # Draw the Virtual Gate line
    cv2.line(frame, (0, line_y), (width, line_y), line_color, 4)

    # Draw HUD text stats
    cv2.putText(frame, f"IN: {passengers_in}", (20, 50), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 3)
    cv2.putText(frame, f"OUT: {passengers_out}", (20, 90), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 3)
    cv2.putText(frame, f"CURRENT OCCUPANCY: {current_occupancy}", (20, 130), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 0), 3)
    
    cv2.imshow("InstaRoute AI Live Gateway Tracker", frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()
