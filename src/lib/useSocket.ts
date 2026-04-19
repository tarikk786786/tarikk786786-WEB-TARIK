import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";

export function useSocket() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [modelStatus, setModelStatus] = useState<any>(null);

  useEffect(() => {
    const socketInstance = io(window.location.origin);
    
    socketInstance.on("connect", () => {
      console.log("Connected to Tarik Real-time Engine");
    });

    socketInstance.on("modelStatusUpdate", (data) => {
      setModelStatus(data);
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  return { socket, modelStatus };
}
