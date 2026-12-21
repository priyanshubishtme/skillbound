# Global phishing and readiness report

[Download the country table](../frontend/public/world-report.csv) or open **Scan → Global phishing report**. Select a country, choose a layer or search the comparison table. The CSV includes source URLs on every row.

| Measure | Coverage | What it counts |
|---|---:|---|
| [Phishing Army](https://phishing.army/) · 21 Dec 2026, 14:03 UTC | 244 endings | Listed hostnames grouped by their last DNS label |
| [ITU Global Cybersecurity Index](https://www.itu.int/dms_pub/itu-d/opb/hdb/D-HDB-GCI.01-2024-PDF-E.pdf#page=33) · 2024, printed pp. 24–25 | 194 countries and economies | National cybersecurity commitments in five tiers |
| [Interisle](https://www.cybercrimeinfocenter.org/phishing-activity-in-tlds-may-april-2026) · May 2025 through April 2026 | 101 mapped endings | Attacks, phishing domains and total domains under management |
| Kaspersky annual reports | 10 per year | Percentage of participating users encountering phishing in each published location |

## Reading the figures

For India, the December snapshot contained 63 listed hostnames ending in .in. Interisle recorded 4,603 attacks using 3,333 phishing domains under .in over its study year. The ITU classified India in Tier 1. Neither Kaspersky table reports an Indian encounter percentage. The datasets use different dates, definitions and sampling methods. Do not sum them or use them to estimate national victim counts.

## Method and coverage

The [standard domains feed](https://phishing.army/download/phishing-army-domains.txt) was aggregated without visiting listed sites. We counted 149,462 distinct normalized hostname entries. Of those, 7,941 used one of the 244 mapped endings. We matched two-letter codes to the [IANA root list](https://data.iana.org/TLD/tlds-alpha-by-domain.txt), with .uk for GB. Generic domains, internationalized alternatives and unmatched endings are excluded. Of the mapped endings, 132 had matches and 112 had none. Zero describes only this feed. Five locations had no matching delegated two-letter suffix (BL, BQ, EH, MF, UM). No individual hostnames are distributed.

Snapshot SHA-256 `aa56014fb6dc7e5dd12db05e2a56b38907fc6be36e82eefea93de985aa0ff4de`. The provider updates this feed over time. The app uses a dated snapshot, independent of skill refresh.

Interisle's [source table](https://www.cybercrimeinfocenter.org/s/Phishing-TLDstats-May2025-Apr2026.csv) includes only endings with at least 30,000 managed domains and 25 phishing domains. We excluded .eu and .su from the two-letter entries because they do not correspond to individual locations in the selector. A blank measure or N/A means no mapped published value.

ITU tiers run from 1 (Role-modelling) to 5 (Building). They describe legal, technical, organizational, capacity development and cooperation measures. They do not measure exposure to phishing.

## Annual user encounters

The percentages below describe how many Kaspersky users in each country encountered a phishing link during the year. They cannot establish how many people lost money, where a scam originated or whether a specific skill is safe.

| [2025 report](https://securelist.com/spam-and-phishing-report-2025/118785/) | Share | [2024 report](https://securelist.com/spam-and-phishing-report-2024/115536/) | Share |
|---|---:|---|---:|
| Peru | 17.46% | Peru | 19.06% |
| Bangladesh | 16.98% | Greece | 18.21% |
| Malawi | 16.65% | Vietnam | 17.53% |
| Tunisia | 16.19% | Madagascar | 17.17% |
| Colombia | 15.67% | Ecuador | 16.90% |
| Brazil | 15.48% | Lesotho | 16.87% |
| Ecuador | 15.27% | Somalia | 16.70% |
| Madagascar | 15.23% | Brunei | 16.55% |
| Kenya | 15.23% | Tunisia | 16.51% |
| Vietnam | 15.05% | Kenya | 16.38% |

Peru led both tables. Its reported share fell by 1.60 percentage points. Each table is ranked independently. Compare by country name when reading across years.

Map markers use approximate [country centers](https://github.com/gavinr/world-countries-centroids) with supplemental coordinates for missing locations. See the [license](centroids-LICENSE.txt). The country selector covers overlapping markers and small territories.

## All locations

[Full CSV with source URLs](../frontend/public/world-report.csv) · [Method and dates](#reading-the-figures)

The snapshot counts listed hostnames by suffix. Attacks and domains use Interisle’s year ending April 2026. The two rightmost columns are Kaspersky encounter percentages. A dash means unavailable.

| Location | Ending | Listed | ITU tier | Attacks | Phishing domains | Managed domains | 2025 % | 2024 % |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Afghanistan | .af | 0 | 5 | — | — | — | — | — |
| Åland Islands | .ax | 0 | — | — | — | — | — | — |
| Albania | .al | 0 | 2 | 92 | 26 | 33,060 | — | — |
| Algeria | .dz | 0 | 3 | — | — | — | — | — |
| American Samoa | .as | 0 | — | — | — | — | — | — |
| Andorra | .ad | 0 | 3 | — | — | — | — | — |
| Angola | .ao | 0 | 4 | — | — | — | — | — |
| Anguilla | .ai | 32 | — | 1,996 | 1,445 | 1,186,447 | — | — |
| Antarctica | .aq | 0 | — | — | — | — | — | — |
| Antigua & Barbuda | .ag | 3 | 5 | — | — | — | — | — |
| Argentina | .ar | 27 | 4 | 595 | 411 | 559,555 | — | — |
| Armenia | .am | 6 | 4 | 131 | 49 | 47,396 | — | — |
| Aruba | .aw | 0 | — | — | — | — | — | — |
| Australia | .au | 14 | 1 | 4,798 | 1,106 | 4,242,607 | — | — |
| Austria | .at | 145 | 2 | 1,569 | 1,300 | 1,500,187 | — | — |
| Azerbaijan | .az | 1 | 2 | 63 | 50 | 39,665 | — | — |
| Bahamas | .bs | 0 | 4 | — | — | — | — | — |
| Bahrain | .bh | 1 | 1 | — | — | — | — | — |
| Bangladesh | .bd | 2 | 1 | — | — | — | 16.98 | — |
| Barbados | .bb | 0 | 4 | — | — | — | — | — |
| Belarus | .by | 0 | 3 | 86 | 45 | 138,330 | — | — |
| Belgium | .be | 30 | 1 | 656 | 369 | 1,628,135 | — | — |
| Belize | .bz | 1 | 4 | — | — | — | — | — |
| Benin | .bj | 0 | 2 | — | — | — | — | — |
| Bermuda | .bm | 0 | — | — | — | — | — | — |
| Bhutan | .bt | 0 | 3 | — | — | — | — | — |
| Bolivia | .bo | 3 | 4 | — | — | — | — | — |
| Bosnia & Herzegovina | .ba | 5 | 4 | 87 | 33 | 34,105 | — | — |
| Botswana | .bw | 12 | 3 | — | — | — | — | — |
| Bouvet Island | .bv | 0 | — | — | — | — | — | — |
| Brazil | .br | 135 | 1 | 5,847 | 3,979 | 5,226,330 | 15.48 | — |
| British Indian Ocean Territory | .io | 449 | — | 42,702 | 4,425 | 1,266,007 | — | — |
| British Virgin Islands | .vg | 1 | — | — | — | — | — | — |
| Brunei | .bn | 0 | 3 | — | — | — | — | 16.55 |
| Bulgaria | .bg | 0 | 3 | 113 | 60 | 93,704 | — | — |
| Burkina Faso | .bf | 0 | 3 | — | — | — | — | — |
| Burundi | .bi | 0 | 5 | — | — | — | — | — |
| Cambodia | .kh | 1 | 4 | — | — | — | — | — |
| Cameroon | .cm | 1 | 3 | — | — | — | — | — |
| Canada | .ca | 25 | 2 | 2,142 | 1,855 | 3,482,459 | — | — |
| Cape Verde | .cv | 23 | 4 | 811 | 761 | 53,814 | — | — |
| Caribbean Netherlands | — | — | — | — | — | — | — | — |
| Cayman Islands | .ky | 0 | — | — | — | — | — | — |
| Central African Republic | .cf | 0 | 5 | — | — | — | — | — |
| Chad | .td | 0 | 4 | — | — | — | — | — |
| Chile | .cl | 23 | 3 | 918 | 647 | 580,759 | — | — |
| China | .cn | 27 | 2 | 205,001 | 167,651 | 12,352,863 | — | — |
| Christmas Island | .cx | 1 | — | — | — | — | — | — |
| Cocos (Keeling) Islands | .cc | 1,957 | — | 109,287 | 77,660 | 2,431,298 | — | — |
| Colombia | .co | 260 | 3 | 15,269 | 12,697 | 3,029,515 | 15.67 | — |
| Comoros | .km | 0 | 4 | — | — | — | — | — |
| Congo - Brazzaville | .cg | 0 | 4 | — | — | — | — | — |
| Congo - Kinshasa | .cd | 11 | 3 | — | — | — | — | — |
| Cook Islands | .ck | 0 | — | — | — | — | — | — |
| Costa Rica | .cr | 0 | 3 | — | — | — | — | — |
| Côte d’Ivoire | .ci | 1 | 3 | — | — | — | — | — |
| Croatia | .hr | 1 | 2 | 148 | 89 | 134,044 | — | — |
| Cuba | .cu | 0 | 3 | — | — | — | — | — |
| Curaçao | .cw | 0 | — | — | — | — | — | — |
| Cyprus | .cy | 0 | 1 | — | — | — | — | — |
| Czechia | .cz | 11 | 2 | 6,143 | 5,999 | 1,507,587 | — | — |
| Denmark | .dk | 1 | 1 | 265 | 172 | 1,295,671 | — | — |
| Djibouti | .dj | 0 | 4 | — | — | — | — | — |
| Dominica | .dm | 0 | 4 | — | — | — | — | — |
| Dominican Republic | .do | 10 | 3 | 144 | 129 | 41,752 | — | — |
| Ecuador | .ec | 3 | 2 | 67 | 56 | 48,702 | 15.27 | 16.90 |
| Egypt | .eg | 0 | 1 | — | — | — | — | — |
| El Salvador | .sv | 2 | 4 | — | — | — | — | — |
| Equatorial Guinea | .gq | 0 | 4 | — | — | — | — | — |
| Eritrea | .er | 0 | 5 | — | — | — | — | — |
| Estonia | .ee | 1 | 1 | 233 | 122 | 186,683 | — | — |
| Eswatini | .sz | 0 | 3 | — | — | — | — | — |
| Ethiopia | .et | 5 | 3 | — | — | — | — | — |
| Falkland Islands | .fk | 0 | — | — | — | — | — | — |
| Faroe Islands | .fo | 0 | — | — | — | — | — | — |
| Fiji | .fj | 0 | 4 | — | — | — | — | — |
| Finland | .fi | 8 | 1 | 516 | 397 | 563,938 | — | — |
| France | .fr | 46 | 1 | 3,703 | 3,107 | 4,389,755 | — | — |
| French Guiana | .gf | 0 | — | — | — | — | — | — |
| French Polynesia | .pf | 0 | — | — | — | — | — | — |
| French Southern Territories | .tf | 2 | — | — | — | — | — | — |
| Gabon | .ga | 0 | 4 | — | — | — | — | — |
| Gambia | .gm | 0 | 3 | — | — | — | — | — |
| Georgia | .ge | 5 | 2 | 141 | 90 | 64,428 | — | — |
| Germany | .de | 715 | 1 | 13,021 | 9,765 | 17,675,671 | — | — |
| Ghana | .gh | 0 | 1 | — | — | — | — | — |
| Gibraltar | .gi | 0 | — | — | — | — | — | — |
| Greece | .gr | 19 | 1 | 288 | 186 | 539,146 | — | 18.21 |
| Greenland | .gl | 0 | — | — | — | — | — | — |
| Grenada | .gd | 7 | 4 | — | — | — | — | — |
| Guadeloupe | .gp | 0 | — | — | — | — | — | — |
| Guam | .gu | 0 | — | — | — | — | — | — |
| Guatemala | .gt | 2 | 4 | — | — | — | — | — |
| Guernsey | .gg | 6 | — | 70 | 64 | 57,957 | — | — |
| Guinea | .gn | 0 | 3 | — | — | — | — | — |
| Guinea-Bissau | .gw | 0 | 5 | — | — | — | — | — |
| Guyana | .gy | 6 | 4 | — | — | — | — | — |
| Haiti | .ht | 0 | 4 | — | — | — | — | — |
| Heard & McDonald Islands | .hm | 0 | — | — | — | — | — | — |
| Honduras | .hn | 0 | 4 | — | — | — | — | — |
| Hong Kong SAR China | .hk | 4 | — | 488 | 396 | 236,402 | — | — |
| Hungary | .hu | 8 | 2 | 400 | 319 | 903,601 | — | — |
| Iceland | .is | 10 | 1 | 279 | 96 | 98,466 | — | — |
| India | .in | 63 | 1 | 4,603 | 3,333 | 3,399,185 | — | — |
| Indonesia | .id | 263 | 1 | 7,477 | 4,802 | 1,012,666 | — | — |
| Iran | .ir | 4 | 3 | 668 | 416 | 1,415,642 | — | — |
| Iraq | .iq | 0 | 4 | — | — | — | — | — |
| Ireland | .ie | 3 | 2 | 141 | 88 | 329,712 | — | — |
| Isle of Man | .im | 11 | — | 1,262 | 1,084 | 66,524 | — | — |
| Israel | .il | 4 | 2 | 141 | 83 | 281,799 | — | — |
| Italy | .it | 164 | 1 | 2,035 | 1,682 | 3,319,411 | — | — |
| Jamaica | .jm | 0 | 3 | — | — | — | — | — |
| Japan | .jp | 44 | 1 | 47,233 | 46,845 | 1,804,563 | — | — |
| Jersey | .je | 6 | — | — | — | — | — | — |
| Jordan | .jo | 0 | 1 | — | — | — | — | — |
| Kazakhstan | .kz | 3 | 2 | 286 | 211 | 182,859 | — | — |
| Kenya | .ke | 12 | 1 | 298 | 232 | 112,883 | 15.23 | 16.38 |
| Kiribati | .ki | 0 | 3 | — | — | — | — | — |
| Kuwait | .kw | 0 | 3 | — | — | — | — | — |
| Kyrgyzstan | .kg | 1 | 3 | — | — | — | — | — |
| Laos | .la | 2 | 4 | 150 | 131 | 48,271 | — | — |
| Latvia | .lv | 2 | 3 | 105 | 90 | 131,434 | — | — |
| Lebanon | .lb | 0 | 4 | — | — | — | — | — |
| Lesotho | .ls | 0 | 4 | — | — | — | — | 16.87 |
| Liberia | .lr | 0 | 4 | — | — | — | — | — |
| Libya | .ly | 5 | 3 | 348 | 51 | 32,140 | — | — |
| Liechtenstein | .li | 5 | 4 | 229 | 118 | 70,071 | — | — |
| Lithuania | .lt | 4 | 2 | 230 | 175 | 249,543 | — | — |
| Luxembourg | .lu | 2 | 1 | 206 | 45 | 113,398 | — | — |
| Macao SAR China | .mo | 0 | — | — | — | — | — | — |
| Madagascar | .mg | 3 | 4 | — | — | — | 15.23 | 17.17 |
| Malawi | .mw | 0 | 3 | — | — | — | 16.65 | — |
| Malaysia | .my | 50 | 1 | 8,878 | 7,182 | 799,142 | — | — |
| Maldives | .mv | 0 | 5 | — | — | — | — | — |
| Mali | .ml | 2 | 4 | — | — | — | — | — |
| Malta | .mt | 0 | 2 | — | — | — | — | — |
| Marshall Islands | .mh | 0 | 5 | — | — | — | — | — |
| Martinique | .mq | 0 | — | — | — | — | — | — |
| Mauritania | .mr | 0 | 4 | — | — | — | — | — |
| Mauritius | .mu | 6 | 1 | — | — | — | — | — |
| Mayotte | .yt | 0 | — | — | — | — | — | — |
| Mexico | .mx | 38 | 2 | 1,445 | 1,138 | 1,155,758 | — | — |
| Micronesia | .fm | 3 | 5 | — | — | — | — | — |
| Moldova | .md | 0 | 3 | 120 | 96 | 38,978 | — | — |
| Monaco | .mc | 0 | 3 | — | — | — | — | — |
| Mongolia | .mn | 2 | 3 | — | — | — | — | — |
| Montenegro | .me | 167 | 3 | 11,772 | 5,005 | 1,100,649 | — | — |
| Montserrat | .ms | 2 | — | — | — | — | — | — |
| Morocco | .ma | 2 | 1 | 126 | 103 | 131,224 | — | — |
| Mozambique | .mz | 1 | 3 | — | — | — | — | — |
| Myanmar (Burma) | .mm | 0 | 3 | — | — | — | — | — |
| Namibia | .na | 0 | 4 | — | — | — | — | — |
| Nauru | .nr | 0 | 4 | — | — | — | — | — |
| Nepal | .np | 11 | 3 | — | — | — | — | — |
| Netherlands | .nl | 43 | 1 | 1,824 | 1,523 | 5,978,708 | — | — |
| New Caledonia | .nc | 0 | — | — | — | — | — | — |
| New Zealand | .nz | 11 | 3 | 345 | 270 | 747,776 | — | — |
| Nicaragua | .ni | 0 | 4 | — | — | — | — | — |
| Niger | .ne | 0 | 4 | — | — | — | — | — |
| Nigeria | .ng | 10 | 3 | 973 | 898 | 192,850 | — | — |
| Niue | .nu | 2 | — | 91 | 55 | 195,799 | — | — |
| Norfolk Island | .nf | 4 | — | — | — | — | — | — |
| North Korea | .kp | 0 | 5 | — | — | — | — | — |
| North Macedonia | .mk | 0 | 3 | 57 | 28 | 38,140 | — | — |
| Northern Mariana Islands | .mp | 0 | — | — | — | — | — | — |
| Norway | .no | 2 | 1 | 193 | 124 | 843,277 | — | — |
| Oman | .om | 0 | 1 | — | — | — | — | — |
| Pakistan | .pk | 13 | 1 | 461 | 351 | 148,305 | — | — |
| Palau | .pw | 3 | — | 2,201 | 1,965 | 249,930 | — | — |
| Palestinian Territories | .ps | 0 | 4 | — | — | — | — | — |
| Panama | .pa | 0 | 3 | — | — | — | — | — |
| Papua New Guinea | .pg | 0 | 3 | — | — | — | — | — |
| Paraguay | .py | 2 | 3 | 90 | 47 | 33,585 | — | — |
| Peru | .pe | 14 | 3 | 307 | 202 | 135,296 | 17.46 | 19.06 |
| Philippines | .ph | 24 | 2 | 212 | 179 | 174,589 | — | — |
| Pitcairn Islands | .pn | 0 | — | — | — | — | — | — |
| Poland | .pl | 2,053 | 2 | 6,832 | 3,765 | 2,550,774 | — | — |
| Portugal | .pt | 33 | 1 | 511 | 353 | 459,945 | — | — |
| Puerto Rico | .pr | 0 | — | — | — | — | — | — |
| Qatar | .qa | 1 | 1 | — | — | — | — | — |
| Réunion | .re | 1 | — | 76 | 45 | 40,109 | — | — |
| Romania | .ro | 30 | 2 | 786 | 581 | 624,634 | — | — |
| Russia | .ru | 53 | 2 | 24,746 | 21,814 | 5,969,293 | — | — |
| Rwanda | .rw | 0 | 1 | — | — | — | — | — |
| Samoa | .ws | 4 | 4 | 619 | 236 | 93,492 | — | — |
| San Marino | .sm | 0 | 4 | — | — | — | — | — |
| São Tomé & Príncipe | .st | 7 | 4 | — | — | — | — | — |
| Saudi Arabia | .sa | 3 | 1 | 103 | 85 | 80,115 | — | — |
| Senegal | .sn | 0 | 3 | — | — | — | — | — |
| Serbia | .rs | 7 | 1 | 229 | 179 | 154,409 | — | — |
| Seychelles | .sc | 0 | 4 | — | — | — | — | — |
| Sierra Leone | .sl | 0 | 3 | — | — | — | — | — |
| Singapore | .sg | 2 | 1 | 132 | 74 | 194,566 | — | — |
| Sint Maarten | .sx | 0 | — | — | — | — | — | — |
| Slovakia | .sk | 7 | 2 | 913 | 830 | 475,639 | — | — |
| Slovenia | .si | 2 | 1 | 437 | 396 | 166,751 | — | — |
| Solomon Islands | .sb | 0 | 5 | — | — | — | — | — |
| Somalia | .so | 25 | 4 | — | — | — | — | 16.70 |
| South Africa | .za | 54 | 2 | 1,474 | 1,166 | 1,381,156 | — | — |
| South Georgia & South Sandwich Islands | .gs | 0 | — | — | — | — | — | — |
| South Korea | .kr | 12 | 1 | 2,213 | 598 | 1,033,202 | — | — |
| South Sudan | .ss | 2 | 4 | — | — | — | — | — |
| Spain | .es | 62 | 1 | 7,057 | 2,904 | 2,159,992 | — | — |
| Sri Lanka | .lk | 5 | 2 | 92 | 72 | 87,741 | — | — |
| St. Barthélemy | — | — | — | — | — | — | — | — |
| St. Helena | .sh | 1 | — | 1,583 | 138 | 39,270 | — | — |
| St. Kitts & Nevis | .kn | 0 | 4 | — | — | — | — | — |
| St. Lucia | .lc | 2 | 4 | — | — | — | — | — |
| St. Martin | — | — | — | — | — | — | — | — |
| St. Pierre & Miquelon | .pm | 0 | — | — | — | — | — | — |
| St. Vincent & Grenadines | .vc | 2 | 4 | 936 | 238 | 42,335 | — | — |
| Sudan | .sd | 0 | 4 | — | — | — | — | — |
| Suriname | .sr | 0 | 4 | — | — | — | — | — |
| Svalbard & Jan Mayen | .sj | 0 | — | — | — | — | — | — |
| Sweden | .se | 15 | 1 | 452 | 278 | 1,406,737 | — | — |
| Switzerland | .ch | 36 | 2 | 1,883 | 973 | 2,573,527 | — | — |
| Syria | .sy | 1 | 4 | — | — | — | — | — |
| Taiwan | .tw | 1 | — | 744 | 437 | 355,704 | — | — |
| Tajikistan | .tj | 0 | 4 | — | — | — | — | — |
| Tanzania | .tz | 2 | 1 | 92 | 79 | 36,706 | — | — |
| Thailand | .th | 3 | 1 | 76 | 58 | 82,264 | — | — |
| Timor-Leste | .tl | 1 | 5 | — | — | — | — | — |
| Togo | .tg | 0 | 2 | — | — | — | — | — |
| Tokelau | .tk | 0 | — | 54 | 39 | 77,603 | — | — |
| Tonga | .to | 26 | 4 | 598 | 482 | 67,049 | — | — |
| Trinidad & Tobago | .tt | 0 | 3 | — | — | — | — | — |
| Tunisia | .tn | 2 | 3 | 42 | 34 | 67,971 | 16.19 | 16.51 |
| Türkiye | .tr | 8 | 1 | 3,267 | 2,936 | 1,207,774 | — | — |
| Turkmenistan | .tm | 0 | 4 | — | — | — | — | — |
| Turks & Caicos Islands | .tc | 0 | — | — | — | — | — | — |
| Tuvalu | .tv | 3 | 4 | 793 | 743 | 384,590 | — | — |
| U.S. Outlying Islands | — | — | — | — | — | — | — | — |
| U.S. Virgin Islands | .vi | 0 | — | — | — | — | — | — |
| Uganda | .ug | 0 | 3 | — | — | — | — | — |
| Ukraine | .ua | 8 | 3 | 860 | 395 | 485,371 | — | — |
| United Arab Emirates | .ae | 14 | 1 | 520 | 342 | 312,537 | — | — |
| United Kingdom | .uk | 242 | 1 | 6,869 | 6,157 | 9,954,548 | — | — |
| United States | .us | 42 | 1 | 10,870 | 8,286 | 1,823,691 | — | — |
| Uruguay | .uy | 2 | 2 | 90 | 39 | 100,000 | — | — |
| Uzbekistan | .uz | 0 | 2 | 100 | 80 | 145,849 | — | — |
| Vanuatu | .vu | 68 | 3 | — | — | — | — | — |
| Vatican City | .va | 0 | 5 | — | — | — | — | — |
| Venezuela | .ve | 1 | 4 | — | — | — | — | — |
| Vietnam | .vn | 14 | 1 | 641 | 305 | 526,999 | 15.05 | 17.53 |
| Wallis & Futuna | .wf | 0 | — | — | — | — | — | — |
| Western Sahara | — | — | — | — | — | — | — | — |
| Yemen | .ye | 0 | 5 | — | — | — | — | — |
| Zambia | .zm | 0 | 2 | — | — | — | — | — |
| Zimbabwe | .zw | 2 | 4 | 61 | 53 | 51,168 | — | — |
