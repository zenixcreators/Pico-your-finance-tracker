let welcomeShown = false;
let onboardingSkipped = false;

export function startWelcome(hasOnboarded: boolean): boolean {
  if (onboardingSkipped) return false;
  if (!hasOnboarded) {
    onboardingSkipped = true;
    welcomeShown = true;
    return false;
  }
  // A foreground launch gets a fresh welcome sequence. The flag is retained
  // for onboarding/skip coordination, but reopening the app must replay it.
  welcomeShown = false;
  return true;
}

export function skipWelcome(): void {
  welcomeShown = true;
}

export function markWelcomeShown(): void {
  welcomeShown = true;
}

export function resetWelcomeForTests(): void {
  welcomeShown = false;
  onboardingSkipped = false;
}

export function getGreeting(hour: number, userName: string): string {
  const name = userName ? userName.trim() : "";
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return name ? `${greeting}, ${name}` : greeting;
}

export function getWelcomeTiming(reducedMotion: boolean): { hold: number; exit: number; total: number } {
  return reducedMotion ? { hold: 600, exit: 200, total: 800 } : { hold: 3000, exit: 250, total: 3250 };
}

export type WelcomeCategory = {
  id: string;
  name: string;
  emoji: string;
  color: string;
  bgColor?: string;
  amount?: number;
};

export const defaultWelcomeCategories: WelcomeCategory[] = [
  { id: "food", name: "Food", emoji: "restaurant", color: "#1A73E8", bgColor: "#E8F0FE" },
  { id: "grocery", name: "Grocery", emoji: "cart", color: "#0F7C87", bgColor: "#D9F1F3" },
  { id: "travel", name: "Travel", emoji: "car", color: "#188038", bgColor: "#E6F4EA" },
  { id: "bills", name: "Bills", emoji: "flash", color: "#C26401", bgColor: "#FEEFE3" },
  { id: "health", name: "Health", emoji: "medkit", color: "#B06000", bgColor: "#FEF7E0" },
  { id: "fun", name: "Fun", emoji: "game-controller", color: "#8430CE", bgColor: "#F3E8FD" },
];

export function selectWelcomeCategories(
  categories: WelcomeCategory[],
  breakdown: WelcomeCategory[]
): WelcomeCategory[] {
  const selected = [...breakdown]
    .sort((a, b) => (b.amount || 0) - (a.amount || 0))
    .map((item) => {
      const match = categories.find((c) => c.id === item.id);
      return match ? { ...match, amount: item.amount } : item;
    })
    .slice(0, 6);

  for (const fallback of defaultWelcomeCategories) {
    if (selected.length >= 6) break;
    if (!selected.some((item) => item.id === fallback.id)) {
      const match = categories.find((item) => item.id === fallback.id);
      selected.push(match || fallback);
    }
  }

  return selected.slice(0, 6).map((cat, idx) => {
    const fallback = defaultWelcomeCategories[idx % defaultWelcomeCategories.length];
    return {
      ...cat,
      color: cat.color || fallback.color,
      bgColor: cat.bgColor || fallback.bgColor,
    };
  });
}

export function getWelcomeLayout(width: number, height: number, bottomInset: number) {
  const phoneWidth = Math.min(width, 600);
  const ring = Math.min(phoneWidth * 0.6, 300);
  const coin = ring * 0.47;
  const tile = Math.max(40, Math.min(ring * 0.2, 60));
  const orbit = ring / 2 + 38;
  const centerY = height * 0.42;
  const edgeClearance = Math.max(12, (width - ring) / 2);
  const footerBottom = bottomInset + 48;
  const fontScale = width < 360 ? 0.85 : 1;

  return {
    ring,
    coin,
    tile,
    orbit,
    centerY,
    edgeClearance,
    footerBottom,
    fontScale,
  };
}
