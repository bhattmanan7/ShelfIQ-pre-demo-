import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Inventory from "./pages/Inventory";
import AddProduct from "./pages/AddProduct";
import Scanner from "./pages/Scanner";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <AuthProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div className="absolute left-[-10rem] top-8 h-[30rem] w-[30rem] rounded-full bg-[#2563eb]/55 blur-3xl animate-blob" />
          <div className="absolute right-[-8rem] top-20 h-[28rem] w-[28rem] rounded-full bg-[#14b8a6]/45 blur-3xl animate-blob animate-blob-delay" />
          <div className="absolute left-1/4 bottom-4 h-[24rem] w-[24rem] rounded-full bg-[#22c55e]/45 blur-3xl animate-blob" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.30),transparent_18%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.30),transparent_16%)]" />
        </div>
        <div className="relative z-10">
          <BrowserRouter>
            <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/add-product" element={<AddProduct />} />
            <Route path="/scanner" element={<Scanner />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </div>
    </TooltipProvider>
    </QueryClientProvider>
  </AuthProvider>
);

export default App;
