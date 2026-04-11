import time

import cv2
import requests
from ultralytics import YOLO

FIREBASE_URL = "https://instaroute-d3845-default-rtdb.firebaseio.com/fleetflow/bus_1.json"

last_update_time = time.time()
UPDATE_INTERVAL = 3.0

print("🚀 Loading AI Model... Please wait.")
model = YOLO("yolov8n.pt")

cap = cv2.VideoCapture(0)
print("✅ AI Camera Started. Press 'q' to stop.")

while True:
    ret, frame = cap.read()
    if not ret:
        break

    results = model(frame, verbose=False)
    person_count = 0

    for box in results[0].boxes:
        if int(box.cls[0]) == 0:
            person_count += 1

    current_time = time.time()
    if current_time - last_update_time >= UPDATE_INTERVAL:
        payload = {"occupied": person_count}
        try:
            response = requests.patch(
                FIREBASE_URL,
                json=payload,
                headers={"Content-Type": "application/json"},
                timeout=10,
            )
            if response.status_code == 200:
                print(f"[SUCCESS] Sent to Firebase: {person_count} passengers")
            else:
                print(f"[WARN] Firebase HTTP {response.status_code}: {response.text[:200]}")
            last_update_time = current_time
        except Exception as e:
            print("[ERROR] Firebase update failed:", e)

    cv2.putText(
        frame,
        f"Passengers: {person_count}",
        (20, 50),
        cv2.FONT_HERSHEY_SIMPLEX,
        1,
        (0, 255, 0),
        3,
    )
    cv2.imshow("InstaRoute AI Live Count", frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()
