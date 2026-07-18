import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FeedbackForm } from "./FeedbackForm";
import { useFeedbackPopup } from "../hooks/useFeedbackPopup";

export function FeedbackModal() {
  const { isOpen, setIsOpen, handleSuccessfulSubmit } = useFeedbackPopup();

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[480px]">
        {/* Header */}
        <DialogHeader>
          <DialogTitle>Help Us Improve QuizForge</DialogTitle>
          <DialogDescription>
            We'd love to hear your feedback.
          </DialogDescription>
        </DialogHeader>

        <FeedbackForm onSuccess={handleSuccessfulSubmit} onCancel={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
