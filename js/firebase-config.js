  // Import the functions you need from the SDKs you need
  import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  const firebaseConfig = {
    apiKey: "AIzaSyBCZBIzDSQRI4Dfw69KoUW7NZNFG29o6NA",
    authDomain: "gdes208-a3.firebaseapp.com",
    projectId: "gdes208-a3",
    databaseURL: "https://gdes208-a3-default-rtdb.firebaseio.com",
    storageBucket: "gdes208-a3.firebasestorage.app",
    messagingSenderId: "267142287153",
    appId: "1:267142287153:web:460bb053ed66b3f0c72a10"
  };

  // Initialize Firebase
  export const firebaseApp = initializeApp(firebaseConfig);