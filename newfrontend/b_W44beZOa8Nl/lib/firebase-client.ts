import { initializeApp, getApps, type FirebaseApp } from "firebase/app"
import { getDatabase, type Database } from "firebase/database"

const firebaseConfig = {
  apiKey: "AIzaSyCTSCAa340OevsM9Ap1Oa3hdRMUkQlsB7g",
  authDomain: "instaroute-d3845.firebaseapp.com",
  databaseURL: "https://instaroute-d3845-default-rtdb.firebaseio.com",
  projectId: "instaroute-d3845",
  storageBucket: "instaroute-d3845.firebasestorage.app",
  messagingSenderId: "988788658178",
  appId: "1:988788658178:web:3ed74540b095500902d71b",
}

let app: FirebaseApp | undefined
let db: Database | undefined

export function getFleetFirebaseApp(): FirebaseApp {
  if (!app) {
    app = getApps().length ? getApps()[0]! : initializeApp(firebaseConfig)
  }
  return app
}

export function getFleetDatabase(): Database {
  if (!db) {
    db = getDatabase(getFleetFirebaseApp())
  }
  return db
}

// Base coordinates for GEHU hub
export const GEHU_HUB = { lat: 30.2727, lng: 78.0000, name: "GEHU Campus" }
