import { useState, useEffect, useCallback } from "react";
import { useNavigate, Navigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  Lock,
  ChevronLeft,
  ChevronRight,
  LogIn,
} from "lucide-react";
import Swal from "sweetalert2";
import slide1 from "@/assets/slide-1.png";
import slide2 from "@/assets/slide-2.jpg";
import slide3 from "@/assets/slide-3.png";

const slides = [
  {
    image: slide1,
    title: "Smart Asset Tracking",
    subtitle: "One Click at a Time",
  },
  {
    image: slide2,
    title: "Manage Institutional Assets",
    subtitle: "With Accuracy & Ease",
  },
  {
    image: slide3,
    title: "Real-Time Analytics",
    subtitle: "Reports & Depreciation Insights",
  },
];

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Auto-slide
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const goToSlide = useCallback((index: number) => {
    setCurrentSlide(index);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  }, []);

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  }, []);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const result = await login(email, password);

    if (result.success) {
      await Swal.fire({
        icon: "success",
        title: "Welcome back!",
        text: "You have successfully logged in.",
        timer: 1500,
        showConfirmButton: false,
        customClass: {
          popup: "rounded-xl",
        },
      });
      navigate("/dashboard");
    } else {
      Swal.fire({
        icon: "error",
        title: "Login Failed",
        text: result.error || "Invalid credentials. Please try again.",
        confirmButtonColor: "hsl(var(--primary))",
        customClass: {
          popup: "rounded-xl",
        },
      });
    }

    setIsSubmitting(false);
  };

  return (
    <div className="flex min-h-screen">
      {/* Left Panel - Login Form */}
      <div className="flex w-full lg:w-[45%] flex-col">
        {/* Logo */}
        <div className="flex items-center gap-2 p-6">
          <Building2 className="h-8 w-8 text-primary" />
          <span className="text-xl font-bold">
            Asset<span className="text-primary">IQ</span>
          </span>
        </div>

        {/* Form centered */}
        <div className="flex flex-1 items-center justify-center px-8 pb-8">
          <div className="w-full max-w-md space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Login to your Account
              </h1>
              <p className="text-sm text-muted-foreground mt-2">
                Enter your credentials to access the system
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link
                    to="/forgot-password"
                    className="text-sm text-primary hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    className="pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="mr-2 h-4 w-4" />
                )}
                Sign In
              </Button>
            </form>

            {/* Footer note */}
            <div className="text-center text-xs text-muted-foreground">
              <p>
                © {new Date().getFullYear()} AssetIQ. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Image Slider */}
      <div className="hidden lg:block lg:w-[55%] relative overflow-hidden rounded-xl">
        {/* Slides */}
        {slides.map((slide, index) => (
          <div
            key={index}
            className="absolute inset-0 transition-opacity duration-700 ease-in-out"
            style={{ opacity: currentSlide === index ? 1 : 0 }}
          >
            <img
              src={slide.image}
              alt={`Slide ${index + 1}`}
              className="h-full w-full object-cover"
            />
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-primary/60 to-primary/30" />
          </div>
        ))}

        {/* Text overlay at bottom */}
        <div className="absolute bottom-16 left-0 right-0 text-center text-white z-10">
          <h2 className="text-3xl font-bold mb-1">
            {slides[currentSlide].title}
          </h2>
          <p className="text-lg opacity-90">{slides[currentSlide].subtitle}</p>
        </div>

        {/* Navigation arrows */}
        <button
          onClick={prevSlide}
          className="absolute left-4 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition-colors hover:bg-white/30"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          onClick={nextSlide}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition-colors hover:bg-white/30"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Dot indicators */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${
                currentSlide === index
                  ? "bg-white w-6"
                  : "bg-white/50 hover:bg-white/70"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
