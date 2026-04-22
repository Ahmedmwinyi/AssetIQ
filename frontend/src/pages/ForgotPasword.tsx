import { useState, useEffect, useCallback } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Building2,
  Mail,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import Swal from "sweetalert2";
import slide1 from "@/assets/slide-1.png";
import slide2 from "@/assets/slide-2.jpg";
import slide3 from "@/assets/slide-3.png";

const slides = [
  {
    image: slide1,
    title: "Smart Asset Tracking,",
    subtitle: "One Click at a Time",
  },
  {
    image: slide2,
    title: "Manage Institutional Assets,",
    subtitle: "With Accuracy & Ease",
  },
  {
    image: slide3,
    title: "Real-Time Depreciation,",
    subtitle: "Reports & Analytics",
  },
];

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const { isAuthenticated } = useAuth();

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

//   if (isAuthenticated) {
//     return <Navigate to="/dashboard" replace />;
//   }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsSubmitting(true);

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500));

    setIsSubmitted(true);
    setIsSubmitting(false);
    Swal.fire({
      icon: "success",
      title: "Reset Link Sent!",
      text: "If an account exists with that email, you will receive a password reset link.",
      confirmButtonColor: "hsl(var(--primary))",
      customClass: {
        popup: "rounded-xl",
      },
    });
  };

  return (
    <div className="flex min-h-screen">
      {/* Left Panel */}
      <div className="flex w-full lg:w-[45%] flex-col">
        {/* Logo */}
        <div className="flex items-center gap-2 p-6">
          <Building2 className="h-8 w-8 text-primary" />
          <span className="text-xl font-bold">
            Assets <span className="text-primary">Pro</span>
          </span>
        </div>

        {/* Form centered */}
        <div className="flex flex-1 items-center justify-center px-8 pb-8">
          <div className="w-full max-w-md space-y-6">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Login
            </Link>

            {!isSubmitted ? (
              <>
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">
                    Forgot Password
                  </h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Enter your email address and we'll send you a link to reset
                    your password.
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
                        placeholder="Eg. johndoe@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        autoComplete="email"
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Mail className="mr-2 h-4 w-4" />
                    )}
                    Send Reset Link
                  </Button>
                </form>
              </>
            ) : (
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <CheckCircle2 className="h-8 w-8 text-primary" />
                </div>
                <h1 className="text-2xl font-bold tracking-tight">
                  Check your Email
                </h1>
                <p className="text-sm text-muted-foreground">
                  We've sent a password reset link to{" "}
                  <span className="font-medium text-foreground">{email}</span>.
                  Please check your inbox and follow the instructions.
                </p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => {
                    setIsSubmitted(false);
                    setEmail("");
                  }}
                >
                  Try a different email
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Panel - Image Slider */}
      <div className="hidden lg:block lg:w-[55%] relative overflow-hidden">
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
            <div className="absolute inset-0 bg-primary/40" />
          </div>
        ))}

        <div className="absolute bottom-16 left-0 right-0 text-center text-white z-10">
          <h2 className="text-3xl font-bold mb-1">
            {slides[currentSlide].title}
          </h2>
          <p className="text-lg opacity-90">{slides[currentSlide].subtitle}</p>
        </div>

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
