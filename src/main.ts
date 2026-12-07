import "./styles/main.css";
import { bootstrap, type BootstrapHandle } from "./app/bootstrap";

let activeHandle: BootstrapHandle | null = null;

function shutdown(): void {
  if (activeHandle) {
    activeHandle.dispose();
    activeHandle = null;
  }
}

window.addEventListener("beforeunload", shutdown, { once: true });

void bootstrap()
  .then((handle) => {
    activeHandle = handle;
  })
  .catch((error: unknown) => {
    console.error("Failed to bootstrap 60-Second Octagon:", error);
  });
