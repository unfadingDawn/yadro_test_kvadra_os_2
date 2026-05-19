import { useState, useEffect } from "react";

export function useMetrics() {
  const [metrics, setMetrics] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    console.log("Attempting to connect to WebSocket...");
    const ws = new WebSocket("ws://localhost:8080/metrics");

    ws.onopen = () => {
      console.log("WebSocket Connected");
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setMetrics(data);
      } catch (err) {
        console.error("JSON Parse Error", err);
      }
    };

    ws.onclose = (e) => {
      console.log("WebSocket Closed", e.reason);
      setIsConnected(false);
    };

    ws.onerror = (err) => {
      console.error("WebSocket Error", err);
    };

    return () => {
      console.log("Cleaning up WebSocket...");
      ws.close();
    };
  }, []); // <-- ВАЖНО: Массив зависимостей должен быть пустым!

  return { metrics, isConnected };
}
