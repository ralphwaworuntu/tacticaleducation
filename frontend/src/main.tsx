import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import App from "./App";
import "./index.css";
import { queryClient } from "./lib/queryClient";
import { ThemeProvider } from "@/components/common/ThemeProvider";

const router = createBrowserRouter([
  {
    path: "*",
    element: (
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <App />
          <Toaster richColors position="top-center" closeButton />
        </QueryClientProvider>
      </ThemeProvider>
    ),
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
