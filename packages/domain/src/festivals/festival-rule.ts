// The festival rule book's own shapes (`rules/*.json`), typed from the keys the files hold.

/** One festival in `festival_rules_v3.json`. */
export interface FestivalRule {
  name_en?: string;
  name_ne?: string;
  /** lunar, ad_fixed, bs_fixed, solar, announced, ayana, adhik_arambha. */
  type?: string;
  lunar_month?: string;
  tithi?: number;
  paksha?: string;
  adhik_policy?: string;
  date_selection?: string;
  end_at?: string;
  end_extra_days?: number;
  end_tithi?: number;
  end_date_selection?: string;
  duration_days?: number;
  notes?: string;
  importance?: string;
  category?: string;
  audience?: string;
  month_model?: string;
  bs_month?: number;
  bs_day?: number;
  solar_day?: number;
  from_bs_year?: number;
  ad_month?: number;
  ad_day?: number;
  from_ad_year?: number;
  tradition?: string;
  ayana?: string;
  alias_of?: string;
  subsumed_by?: string;
  /** Sorted after the day's other rows. */
  block?: boolean;
}

/** One BS year's entry in `holiday_overrides_v1.json`: a rule with its announced dates. */
export interface HolidayOverride extends FestivalRule {
  id?: string;
  start_date?: string;
  end_date?: string;
  omit?: boolean;
}

/** A festival's (or a family's) text in `festival_details_v1.json`. */
export interface FestivalDetailText {
  about_ne?: string;
  about_en?: string;
  vidhi_ne?: string[];
  vidhi_en?: string[];
  /** Families only: the id fragment the family covers. */
  match?: string;
}
