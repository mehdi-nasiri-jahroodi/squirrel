import { formatMoney, useTranslation } from "@squirrel/i18n";

// Long amounts get smaller, so they still fit on a phone.
function chooseHugeSize(length: number) {
  if (length <= 8) return "text-5xl md:text-6xl";
  return length <= 11 ? "text-4xl md:text-5xl" : "text-3xl md:text-4xl";
}

const SIZE_CLASSES = {
  // As large as the text around it.
  text: "",
  medium: "text-xl font-bold",
  large: "text-2xl font-bold",
};

export type AmountProps = {
  money: Parameters<typeof formatMoney>[0];
  size?: keyof typeof SIZE_CLASSES | "huge";
  // €3,000 instead of €3,000.00, for single numbers. Lists keep the zeros, so amounts line up.
  hideZeroDecimals?: boolean;
};

export function Amount({ money, size = "text", hideZeroDecimals = false }: AmountProps) {
  const { i18n } = useTranslation();
  const text = formatMoney(money, i18n.language, { hideZeroDecimals });
  const look =
    size === "huge"
      ? `font-bold tracking-tight font-stretch-112% ${chooseHugeSize(text.length)}`
      : SIZE_CLASSES[size];

  // bdi keeps the minus, the currency and the digits in order inside right-to-left text. The span
  // around it follows the page, so the amount starts on the same side as its title.
  return (
    <span className={`whitespace-nowrap tabular-nums ${look}`}>
      <bdi>{text}</bdi>
    </span>
  );
}
