// Plain "en" is American and puts the month first. Our English texts do not.
export const dateLocale = (locale: string) => (locale === "en" ? "en-GB" : locale);
