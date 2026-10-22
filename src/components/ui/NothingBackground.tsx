import { AnimatedBackground } from "@/components/ui/AnimatedBackground";

type NothingBackgroundProps = {
  tabName?: "Home" | "Analysis" | "Explore" | "Profile";
  budgetRatio?: number;
};

export const NothingBackground = ({ tabName = "Home", budgetRatio = 0 }: NothingBackgroundProps) => {
  return <AnimatedBackground tabName={tabName} budgetRatio={budgetRatio} />;
};
