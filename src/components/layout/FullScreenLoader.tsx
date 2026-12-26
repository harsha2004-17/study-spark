import { useState, useEffect } from "react";
import { EngagingLoader } from "@/components/quiz/EngagingLoader";

const topicsSteps = [
    "🔎 Searching trusted sources...",
    "📚 Extracting key concepts...",
    "🧠 Generating intelligent questions...",
    "✨ Finalizing your quiz..."
];

const pdfSteps = [
    "📄 Reading your PDF...",
    "📚 Extracting important concepts...",
    "🧠 Generating smart questions...",
    "✨ Preparing your quiz..."
];

interface FullScreenLoaderProps {
    isGenerating: boolean;
    isSuccess: boolean;
    mode: "topic" | "pdf";
}

export function FullScreenLoader({ isGenerating, isSuccess, mode }: FullScreenLoaderProps) {
    const [currentStep, setCurrentStep] = useState(0);

    useEffect(() => {
        if (!isGenerating || isSuccess) return;

        const activeSteps = mode === "topic" ? topicsSteps : pdfSteps;

        // Cycle through steps every 2.5s (until the last step where it stays)
        const stepInterval = setInterval(() => {
            setCurrentStep((prev) => (prev < activeSteps.length - 1 ? prev + 1 : prev));
        }, 2500);

        return () => {
            clearInterval(stepInterval);
        };
    }, [isGenerating, isSuccess, mode]);

    if (!isGenerating && !isSuccess) return null;

    const activeSteps = mode === "topic" ? topicsSteps : pdfSteps;
    const currentStepText = activeSteps[currentStep];

    return (
        <div
            className={`fixed inset-0 z-50 flex flex-col items-center bg-background transition-opacity duration-500 ease-in-out ${isSuccess ? "opacity-0 pointer-events-none" : "opacity-100"
                }`}
        >
            {/* Top Pill Overlay */}
            <div className="absolute top-12 left-1/2 -translate-x-1/2 w-max max-w-[90vw] animate-in slide-in-from-top-4 fade-in duration-500 z-10">
                <div className="flex items-center justify-between gap-6 rounded-xl border bg-muted/40 px-4 py-3 shadow-sm backdrop-blur-md min-w-[320px]">
                    <div className="flex items-center gap-4">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-foreground text-xs font-bold text-foreground">
                            {currentStep + 1}
                        </div>
                        <div className="text-sm font-medium text-foreground">
                            {isSuccess ? "✅ Quiz ready!" : currentStepText}
                        </div>
                    </div>
                    {/* Animated Dots */}
                    {!isSuccess && (
                        <div className="flex gap-1.5 pl-4">
                            <span className="h-1.5 w-1.5 rounded-full bg-foreground animate-bounce" style={{ animationDelay: "0ms" }}></span>
                            <span className="h-1.5 w-1.5 rounded-full bg-foreground animate-bounce" style={{ animationDelay: "150ms" }}></span>
                            <span className="h-1.5 w-1.5 rounded-full bg-foreground animate-bounce" style={{ animationDelay: "300ms" }}></span>
                        </div>
                    )}
                </div>
            </div>

            {/* Circular Engaging UI & Skeletons Layout */}
            <div className="flex-1 w-full flex flex-col items-center justify-center gap-6 px-4 pt-28 pb-12 overflow-y-auto">
                <div className="w-full max-w-lg">
                    <EngagingLoader
                        mode="quiz"
                        title={isSuccess ? "Quiz ready!" : currentStepText}
                        subtitle="Hang tight — we are crafting and validating your questions."
                        progress={isSuccess ? 100 : Math.min(92, (currentStep + 1) * 23)}
                    />
                </div>
                <div
                    className="w-full max-w-2xl space-y-4 opacity-40 hidden sm:block"
                    style={{ maskImage: "linear-gradient(to bottom, black 40%, transparent 100%)", WebkitMaskImage: "linear-gradient(to bottom, black 40%, transparent 100%)" }}
                >
                    <div className="w-full rounded-xl border bg-card p-6 shadow-sm">
                        <div className="mb-4 h-5 w-3/4 rounded bg-muted/60 animate-pulse"></div>
                        <div className="space-y-3">
                            <div className="h-10 w-full rounded bg-muted/30 animate-pulse"></div>
                            <div className="h-10 w-full rounded bg-muted/30 animate-pulse"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
