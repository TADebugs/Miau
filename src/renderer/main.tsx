import React from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <React.StrictMode>
      <main>
        <p>MIAU / LOCAL COMPANION</p>
        <h1>A little company.</h1>
        <p>Your desktop cat is taking shape.</p>
        <p>Local only. No screen capture. No model calls.</p>
      </main>
    </React.StrictMode>,
  );
