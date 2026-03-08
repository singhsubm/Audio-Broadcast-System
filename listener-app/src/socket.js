import { io } from "socket.io-client";

// 👇 YAHAN APNA ASLI IP DAALO (Check ipconfig)
const SERVER_IP = "10.42.53.136"; 
const PORT = "4000";

//const serverURL = 'https://89c3-2402-3a80-369-cf79-79f1-ef1a-ea09-84bd.ngrok-free.app/'; // Ngrok URL for testing
const serverURL = 'http://10.42.53.136:4000'; // Local server URL

export const socket = io(serverURL, {
  transports: ["websocket"],
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});