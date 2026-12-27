// {{APP_NAME}} (React + Vite) — {{SIGNATURE}}
import React, { useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: 20, textAlign: "center" }}>
      <h1>{{APP_NAME}}</h1>
      <p>ID : <code>{{APP_ID}}</code></p>
      <button onClick={() => setCount(c => c + 1)}>
        Compteur : {count}
      </button>
      <footer style={{ marginTop: 24, opacity: 0.7 }}>{{SIGNATURE}}</footer>
    </main>
  );
}
