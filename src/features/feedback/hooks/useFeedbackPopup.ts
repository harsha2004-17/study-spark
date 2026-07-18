import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { getRouteExperience } from "../../shared/utils/routeExperience";
import { feedbackStorage } from "../utils/feedbackStorage";

export const useFeedbackPopup = () => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const location = useLocation();

  const isEligible = getRouteExperience(location.pathname).feedback;

  useEffect(() => {
    // Rule 8: Do not initialize timers on excluded routes
    if (!isEligible) {
      return;
    }

    const alreadySubmitted = feedbackStorage.isSubmitted();
    const alreadyShownThisSession = feedbackStorage.isShownThisSession();

    if (alreadySubmitted || alreadyShownThisSession) {
      return;
    }

    // Start 15-second delay timer on eligible page
    const timer = setTimeout(() => {
      // Re-evaluate in case page state changed during the 15 seconds
      const stillEligible = getRouteExperience(location.pathname).feedback;
      const nowSubmitted = feedbackStorage.isSubmitted();
      const nowShownThisSession = feedbackStorage.isShownThisSession();

      if (stillEligible && !nowSubmitted && !nowShownThisSession) {
        setIsOpen(true);
        feedbackStorage.setShownThisSession(true);
      }
    }, 15000); // 15 seconds

    return () => clearTimeout(timer);
  }, [location.pathname, isEligible]);

  const closePopup = () => {
    setIsOpen(false);
  };

  const handleSuccessfulSubmit = () => {
    feedbackStorage.setSubmitted(true);
    setIsOpen(false);
  };

  return {
    isOpen,
    setIsOpen,
    closePopup,
    handleSuccessfulSubmit,
  };
};
