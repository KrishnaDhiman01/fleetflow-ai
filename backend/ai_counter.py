import cv2
from ultralytics import YOLO
import firebase_admin
from firebase_admin import credentials, db

# 1. Firebase Connection
cred = credentials.Certificate("serviceAccountKey.json")
if not firebase_admin._apps:
    firebase_admin.initialize_app(cred, {
        'databaseURL': 'https://instaroute-d3845-default-rtdb.firebaseio.com'
    })

bus_ref = db.reference('fleetflow/bus_1')

# 2. YOLOv8 Model Load karo
print("🚀 Loading AI Model... Please wait.")
model = YOLO('yolov8n.pt') 

# 3. Webcam Open karo
cap = cv2.VideoCapture(0)

print("✅ AI Camera Started. Press 'q' to stop.")

while True:
    ret, frame = cap.read()
    if not ret: break

    # AI Detection
    results = model(frame, verbose=False)
    person_count = 0
    
    for box in results[0].boxes:
        if int(box.cls[0]) == 0: # 0 = Person
            person_count += 1

    # Firebase Update (Sirf 'occupied' field badlega)
    bus_ref.update({'occupied': person_count})

    # Screen pe count dikhao
    cv2.putText(frame, f"Passengers: {person_count}", (20, 50), 
                cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 3)
    cv2.imshow('InstaRoute AI Live Count', frame)

    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()