import { type Currency, currencySchema } from "@squirrel/schemas";

// Browsers do not know which currency a place uses. Older names are here too, because some
// browsers still give them, such as "Asia/Calcutta".
const TIME_ZONES: Record<Currency, string> = {
  EUR: `
    Africa/Ceuta America/Cayenne America/Guadeloupe America/Marigot America/Martinique
    America/Miquelon America/St_Barthelemy Asia/Nicosia Atlantic/Azores Atlantic/Canary
    Atlantic/Madeira Europe/Amsterdam Europe/Andorra Europe/Athens Europe/Berlin Europe/Bratislava
    Europe/Brussels Europe/Busingen Europe/Dublin Europe/Helsinki Europe/Lisbon Europe/Ljubljana
    Europe/Luxembourg Europe/Madrid Europe/Malta Europe/Mariehamn Europe/Monaco Europe/Paris
    Europe/Podgorica Europe/Riga Europe/Rome Europe/San_Marino Europe/Sofia Europe/Tallinn
    Europe/Vatican Europe/Vienna Europe/Vilnius Europe/Zagreb Indian/Mayotte Indian/Reunion`,
  USD: `
    America/Adak America/Anchorage America/Boise America/Chicago America/Denver America/Detroit
    America/El_Salvador America/Grand_Turk America/Guayaquil America/Indiana/Indianapolis
    America/Indiana/Knox America/Indiana/Marengo America/Indiana/Petersburg
    America/Indiana/Tell_City America/Indiana/Vevay America/Indiana/Vincennes
    America/Indiana/Winamac America/Indianapolis America/Juneau America/Kentucky/Louisville
    America/Kentucky/Monticello America/Kralendijk America/Los_Angeles America/Louisville
    America/Menominee America/Metlakatla America/New_York America/Nome America/North_Dakota/Beulah
    America/North_Dakota/Center America/North_Dakota/New_Salem America/Panama America/Phoenix
    America/Puerto_Rico America/Sitka America/St_Thomas America/Tortola America/Yakutat Asia/Dili
    Pacific/Chuuk Pacific/Galapagos Pacific/Guam Pacific/Honolulu Pacific/Kosrae Pacific/Kwajalein
    Pacific/Majuro Pacific/Midway Pacific/Pago_Pago Pacific/Palau Pacific/Pohnpei Pacific/Ponape
    Pacific/Saipan Pacific/Truk Pacific/Wake`,
  GBP: "Europe/Guernsey Europe/Isle_of_Man Europe/Jersey Europe/London",
  CHF: "Europe/Vaduz Europe/Zurich",
  TRY: "Asia/Famagusta Asia/Istanbul Europe/Istanbul",
  CAD: `
    America/Atikokan America/Blanc-Sablon America/Cambridge_Bay America/Coral_Harbour
    America/Creston America/Dawson America/Dawson_Creek America/Edmonton America/Fort_Nelson
    America/Glace_Bay America/Goose_Bay America/Halifax America/Inuvik America/Iqaluit
    America/Moncton America/Montreal America/Nipigon America/Pangnirtung America/Rainy_River
    America/Rankin_Inlet America/Regina America/Resolute America/St_Johns America/Swift_Current
    America/Thunder_Bay America/Toronto America/Vancouver America/Whitehorse America/Winnipeg
    America/Yellowknife`,
  AUD: `
    Australia/Adelaide Australia/Brisbane Australia/Broken_Hill Australia/Currie Australia/Darwin
    Australia/Eucla Australia/Hobart Australia/Lindeman Australia/Lord_Howe Australia/Melbourne
    Australia/Perth Australia/Sydney Indian/Christmas Indian/Cocos Pacific/Funafuti Pacific/Nauru
    Pacific/Norfolk Pacific/Tarawa`,
  SEK: "Europe/Stockholm",
  NOK: "Arctic/Longyearbyen Europe/Oslo",
  DKK: `
    America/Danmarkshavn America/Godthab America/Nuuk America/Scoresbysund America/Thule
    Atlantic/Faeroe Atlantic/Faroe Europe/Copenhagen`,
  PLN: "Europe/Warsaw",
  CZK: "Europe/Prague",
  AED: "Asia/Dubai",
  CNY: "Asia/Shanghai Asia/Urumqi",
  INR: "Asia/Calcutta Asia/Kolkata",
  JPY: "Asia/Tokyo",
  KRW: "Asia/Seoul",
};

const CURRENCY_BY_TIME_ZONE = new Map(
  currencySchema.options.flatMap((currency) =>
    TIME_ZONES[currency]
      .trim()
      .split(/\s+/)
      .map((timeZone) => [timeZone, currency] as const),
  ),
);

// Empty for every other place, so the person chooses.
export const suggestCurrency = (timeZone: string) => CURRENCY_BY_TIME_ZONE.get(timeZone) ?? "";
