//! Prints the BS month grid as the device tables pack it
//! (`packages/domain/src/calendar/bs-calendar-data/*.json`): `first last` years,
//! one line per year with Baishakh 1 and the twelve month lengths.
//!
//! `cargo run -p calendar --example bs_table -- 1 3001`

use calendar::month_starts;

fn main() {
    let mut args = std::env::args()
        .skip(1)
        .map(|a| a.parse::<i32>().expect("a year"));
    let (first, last) = (args.next().unwrap_or(1), args.next().unwrap_or(3001));
    let mut next = month_starts(first).expect("first year")[0];
    for year in first..=last {
        let starts = month_starts(year).expect("year solves");
        assert_eq!(
            starts[0], next,
            "BS {year} Baishakh 1 follows the year before"
        );
        let following = month_starts(year + 1).expect("next year solves")[0];
        let lengths: Vec<String> = (0..12)
            .map(|i| {
                let end = if i < 11 { starts[i + 1] } else { following };
                format!("{}", (end.to_jd_ut() - starts[i].to_jd_ut()).round())
            })
            .collect();
        println!("{year} {} {}", starts[0], lengths.join(","));
        next = following;
    }
}
