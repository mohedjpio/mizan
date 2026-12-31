/* ميزان — shared helpers, icons, shell and small components */
(function () {
  const M = window.MIZAN;
  const METHODS = {
    cash: { label: 'كاش', icon: 'cash', color: '#0f766e', tint: '#e6f6f2' },
    wallet: { label: 'محفظة', icon: 'wallet', color: '#1d4ed8', tint: '#e8effd' },
    instapay: { label: 'إنستاباي', icon: 'bolt', color: '#7c3aed', tint: '#f1eafe' },
  };
  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    receipt: '<path d="M4 2.5h16v19l-3-2-2 2-3-2-3 2-2-2-3 2z"/><path d="M8 7h8M8 11h8M8 15h5"/>',
    chart: '<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6" rx="1"/><rect x="12.5" y="8" width="3" height="10" rx="1"/><rect x="18" y="5" width="3" height="13" rx="1"/>',
    bag: '<path d="M6 8h12l1 12H5z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v.01M18 14.5v.01"/>',
    wallet: '<path d="M20 8V6.5A2.5 2.5 0 0 0 17.5 4H5.5A2.5 2.5 0 0 0 3 6.5v11A2.5 2.5 0 0 0 5.5 20h12a2.5 2.5 0 0 0 2.5-2.5V16"/><path d="M21 8h-5a2.5 2.5 0 0 0 0 5h5z"/>',
    bolt: '<path d="M13 2 4.5 13.5H11l-1 8.5L19.5 10H13z"/>',
    check: '<path d="m4 12.5 5 5L20 6.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    logout: '<path d="M15 17l5-5-5-5"/><path d="M20 12H9"/><path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5S20 17 20 21"/>',
    lock: '<rect x="4.5" y="10" width="15" height="10.5" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    arrow: '<path d="M14 6l-6 6 6 6"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
    scale: '<path d="M12 4.5v15.5M8 20h8"/><path d="M4.5 8h15"/><path d="M4.5 8 1.8 14a3.4 3.4 0 0 0 5.4 0Z"/><path d="M19.5 8l2.7 6a3.4 3.4 0 0 1-5.4 0Z"/>',
    alert: '<path d="M12 4 3 20h18z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8 2 2-2 2 1.5 1.5L18 12l-1.5-1.5L15 12"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
    phone: '<path d="M6.5 3h3l1.5 4-2 1.5a11 11 0 0 0 5 5L15.5 11l4 1.5v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.5 5.2 2 2 0 0 1 6.5 3z"/>',
    bell: '<path d="M18 8.5a6 6 0 1 0-12 0c0 6.5-2.5 8.5-2.5 8.5h17S18 15 18 8.5z"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.2-4.2"/>',
    download: '<path d="M12 3.5v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4 20.5h16"/>',
    print: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="7.5" rx="2"/><path d="M7 16.5h10V21H7z"/>',
  };
  function icon(name, cls) {
    return `<svg class="${cls || 'ico'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.grid}</svg>`;
  }
  const WORDMARK = {
    ar: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -80 259.4 112" fill="currentColor"><path d="M35.6 24.8Q26.5 24.8 19.3 21.450000000000003Q12.100000000000001 18.1 8.05 12.25Q4.0 6.4 4.0 -0.9Q4.0 -3.0 4.300000000000001 -6.2Q4.6000000000000005 -9.4 5.1000000000000005 -13.3Q5.6000000000000005 -17.2 6.25 -21.450000000000003Q6.9 -25.700000000000003 7.5 -29.700000000000003L24.5 -27.5Q23.400000000000002 -20.900000000000002 22.700000000000003 -15.55Q22.0 -10.200000000000001 21.6 -6.550000000000001Q21.200000000000003 -2.9000000000000004 21.200000000000003 -1.1Q21.200000000000003 2.4000000000000004 22.800000000000004 4.9Q24.400000000000002 7.4 27.650000000000002 8.8Q30.900000000000002 10.200000000000001 35.6 10.200000000000001Q40.7 10.200000000000001 43.5 8.75Q46.300000000000004 7.300000000000001 47.400000000000006 4.9Q48.5 2.5 48.5 -0.30000000000000004V-50.300000000000004H65.7V-0.30000000000000004Q65.7 7.2 61.85 12.85Q58.0 18.5 51.2 21.65Q44.400000000000006 24.8 35.6 24.8ZM26.3 -56.50000000000001V-69.60000000000001H43.6V-56.50000000000001Z M80.8 0.0V-70.0H97.9V0.0Z M157.2 0.0V-50.300000000000004H174.4V-5.7L163.7 -14.600000000000001H188.0V0.0ZM136.5 -25.6V-40.300000000000004H157.2V-25.6ZM112.2 26.700000000000003Q111.1 26.700000000000003 109.5 26.6Q107.9 26.5 106.1 26.3L106.4 12.0Q108.2 12.0 109.75 12.05Q111.3 12.100000000000001 112.0 12.100000000000001Q115.4 12.100000000000001 117.35 9.350000000000001Q119.3 6.6000000000000005 119.3 1.4000000000000001V-50.300000000000004H136.5V1.4000000000000001Q136.5 8.700000000000001 133.45 14.450000000000003Q130.4 20.200000000000003 124.95 23.450000000000003Q119.5 26.700000000000003 112.2 26.700000000000003ZM188.0 0.0V-14.600000000000001Q188.5 -14.600000000000001 188.85 -14.100000000000001Q189.2 -13.600000000000001 189.45 -12.650000000000002Q189.7 -11.700000000000001 189.85 -10.350000000000001Q190.0 -9.0 190.0 -7.300000000000001Q190.0 -5.6000000000000005 189.85 -4.25Q189.7 -2.9000000000000004 189.45 -1.9500000000000002Q189.2 -1.0 188.85 -0.5Q188.5 0.0 188.0 0.0ZM119.3 -59.7V-72.80000000000001H136.6V-59.7ZM147.1 23.500000000000007V10.400000000000006H163.5V23.500000000000007ZM168.4 23.500000000000007V10.400000000000006H184.70000000000002V23.500000000000007Z M187.9 0.0V-14.600000000000001H237.9L231.6 -8.700000000000001V-25.0Q231.6 -29.400000000000002 230.7 -31.75Q229.8 -34.1 227.5 -35.05Q225.2 -36.0 220.9 -36.0Q216.9 -36.0 213.10000000000002 -35.5Q209.3 -35.0 207.1 -34.1L217.9 -44.0Q217.3 -41.800000000000004 216.75 -38.400000000000006Q216.2 -35.0 215.85 -31.200000000000003Q215.5 -27.400000000000002 215.5 -23.900000000000002Q215.5 -20.900000000000002 215.8 -17.3Q216.1 -13.700000000000001 216.55 -10.9Q217.0 -8.1 217.2 -7.1000000000000005L200.9 -2.6Q200.4 -4.1000000000000005 199.8 -7.300000000000001Q199.2 -10.5 198.8 -14.8Q198.4 -19.1 198.4 -23.900000000000002Q198.4 -28.900000000000002 198.85000000000002 -33.550000000000004Q199.3 -38.2 200.0 -41.95Q200.7 -45.7 201.3 -47.900000000000006Q203.8 -48.800000000000004 209.10000000000002 -49.7Q214.4 -50.6 220.9 -50.6Q230.3 -50.6 236.45 -48.1Q242.6 -45.6 245.7 -40.0Q248.8 -34.4 248.8 -24.8V0.0ZM188.0 0.0Q187.5 0.0 187.1 -0.5Q186.7 -1.0 186.5 -1.9500000000000002Q186.3 -2.9000000000000004 186.15 -4.25Q186.0 -5.6000000000000005 186.0 -7.300000000000001Q186.0 -9.600000000000001 186.2 -11.200000000000001Q186.4 -12.8 186.85000000000002 -13.700000000000001Q187.3 -14.600000000000001 188.0 -14.600000000000001Z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>',
    en: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="14 -1434 3862 2278" fill="currentColor"><g transform="scale(1,-1)"><path d="M1087 39Q1099 31 1092.0 15.0Q1085 -1 1066.0 -17.5Q1047 -34 1021.0 -46.0Q995 -58 969 -57Q944 -56 920.0 -42.0Q896 -28 877.5 1.5Q859 31 847.5 75.0Q836 119 836 180V1128Q836 1186 824.5 1218.0Q813 1250 797.5 1264.5Q782 1279 765.5 1281.5Q749 1284 739 1284Q728 1284 711.0 1281.0Q694 1278 678.5 1261.5Q663 1245 652.0 1209.5Q641 1174 641 1108V2Q644 2 647.5 -1.5Q651 -5 651 -8Q651 -16 639.5 -24.5Q628 -33 611.0 -40.5Q594 -48 572.5 -52.5Q551 -57 532 -57Q512 -57 496.5 -52.0Q481 -47 481 -18V1128Q481 1186 470.5 1218.0Q460 1250 445.0 1264.5Q430 1279 413.5 1281.5Q397 1284 385 1284Q375 1284 358.5 1281.5Q342 1279 326.0 1264.5Q310 1250 298.5 1218.0Q287 1186 287 1128V221Q287 85 242.0 14.0Q197 -57 111 -57Q82 -57 63.5 -47.0Q45 -37 34.0 -22.0Q23 -7 18.5 10.0Q14 27 14 41Q14 48 18.5 50.0Q23 52 31.0 52.0Q39 52 49.0 52.5Q59 53 70 57Q80 61 90.5 73.0Q101 85 109.0 108.0Q117 131 122.0 166.0Q127 201 127 252V1108Q127 1198 149.5 1260.0Q172 1322 208.0 1361.0Q244 1400 289.5 1417.0Q335 1434 381 1434Q394 1434 416.0 1431.5Q438 1429 464.5 1420.0Q491 1411 518.0 1394.5Q545 1378 569 1350Q588 1378 611.0 1394.5Q634 1411 656.5 1420.0Q679 1429 699.5 1431.5Q720 1434 735 1434Q783 1434 829.5 1417.0Q876 1400 912.5 1361.0Q949 1322 972.0 1260.0Q995 1198 995 1108V197Q995 165 1002.5 139.5Q1010 114 1022.5 94.5Q1035 75 1052.0 61.5Q1069 48 1087 39Z"/><path d="M1302 985Q1277 985 1254.5 995.0Q1232 1005 1215.5 1022.0Q1199 1039 1189.0 1061.5Q1179 1084 1179 1110Q1179 1137 1189.0 1160.0Q1199 1183 1215.5 1199.5Q1232 1216 1254.5 1225.5Q1277 1235 1302 1235Q1329 1235 1352.0 1225.5Q1375 1216 1391.5 1199.5Q1408 1183 1417.5 1160.0Q1427 1137 1427 1110Q1427 1084 1417.5 1061.5Q1408 1039 1391.5 1022.0Q1375 1005 1352.0 995.0Q1329 985 1302 985ZM1349 172Q1349 165 1350.0 149.5Q1351 134 1356.0 118.0Q1361 102 1372.0 90.0Q1383 78 1403 78Q1433 78 1455.5 100.0Q1478 122 1494.5 155.0Q1511 188 1522.0 226.5Q1533 265 1540 299Q1546 330 1558.5 344.0Q1571 358 1585.5 359.5Q1600 361 1614.5 352.0Q1629 343 1640.5 328.5Q1652 314 1657.5 296.0Q1663 278 1659 262Q1645 211 1622.5 155.0Q1600 99 1565.0 52.0Q1530 5 1481.0 -26.0Q1432 -57 1366 -57Q1325 -57 1293.0 -41.5Q1261 -26 1239.0 0.0Q1217 26 1205.5 61.0Q1194 96 1194 135V682Q1194 711 1189.5 724.0Q1185 737 1185 748Q1185 763 1201.0 772.5Q1217 782 1239 782Q1290 782 1319.5 755.5Q1349 729 1349 692Z"/><path d="M1687 -608Q1687 -528 1709.0 -466.5Q1731 -405 1768.0 -354.0Q1805 -303 1853.0 -258.0Q1901 -213 1953 -166Q1945 -123 1929.5 -83.5Q1914 -44 1890.0 -14.0Q1866 16 1831.5 33.5Q1797 51 1750 51L1722 164Q1776 179 1829.0 210.5Q1882 242 1924.0 289.0Q1966 336 1992.5 398.0Q2019 460 2019 537Q2019 563 2012.0 586.5Q2005 610 1990.5 628.0Q1976 646 1954.0 657.0Q1932 668 1902 668Q1864 668 1832.0 651.0Q1800 634 1771.5 589.5Q1743 545 1715.5 468.0Q1688 391 1660 272Q1653 243 1641.0 232.0Q1629 221 1615.5 223.0Q1602 225 1588.5 236.0Q1575 247 1564.5 263.0Q1554 279 1548.5 296.0Q1543 313 1546 326Q1565 426 1589.5 513.5Q1614 601 1654.0 665.0Q1694 729 1753.5 766.0Q1813 803 1902 803Q1966 803 2017.0 781.0Q2068 759 2102.5 720.5Q2137 682 2155.5 630.5Q2174 579 2174 520Q2174 455 2153.5 398.0Q2133 341 2097.5 293.0Q2062 245 2014.5 207.5Q1967 170 1912 145Q1971 113 2012.5 69.0Q2054 25 2080 -43Q2140 20 2192.5 102.5Q2245 185 2277 299Q2286 331 2298.0 345.5Q2310 360 2326 360Q2338 360 2351.0 352.5Q2364 345 2374.5 333.0Q2385 321 2391.5 306.0Q2398 291 2398 276Q2398 274 2398.0 268.0Q2398 262 2396 256Q2370 172 2337.5 106.0Q2305 40 2268.5 -12.5Q2232 -65 2192.5 -106.5Q2153 -148 2113 -182Q2125 -266 2125 -379Q2125 -460 2113.5 -542.5Q2102 -625 2074.0 -692.0Q2046 -759 2000.0 -801.5Q1954 -844 1884 -844Q1841 -844 1805.0 -825.5Q1769 -807 1742.5 -775.0Q1716 -743 1701.5 -700.0Q1687 -657 1687 -608ZM1970 -408Q1970 -386 1970.0 -360.5Q1970 -335 1968 -307Q1938 -335 1912.5 -365.0Q1887 -395 1869.0 -430.0Q1851 -465 1840.5 -507.5Q1830 -550 1830 -602Q1830 -650 1844.5 -682.5Q1859 -715 1884 -715Q1903 -715 1917.0 -700.0Q1931 -685 1940.5 -660.0Q1950 -635 1956.0 -603.0Q1962 -571 1965.0 -536.5Q1968 -502 1969.0 -469.0Q1970 -436 1970 -408Z"/><path d="M2864 78Q2895 78 2917.5 100.0Q2940 122 2956.5 155.0Q2973 188 2983.5 226.5Q2994 265 3001 299Q3008 331 3021.5 345.5Q3035 360 3051 360Q3063 360 3075.5 352.5Q3088 345 3098.5 333.0Q3109 321 3115.5 306.0Q3122 291 3122 276Q3122 274 3122.0 271.0Q3122 268 3120 262Q3107 211 3084.5 155.0Q3062 99 3027.0 52.0Q2992 5 2942.5 -26.0Q2893 -57 2827 -57Q2773 -57 2733.0 -34.0Q2693 -11 2670 27Q2639 -8 2595.5 -32.5Q2552 -57 2494 -57Q2434 -57 2388.5 -33.0Q2343 -9 2312.0 32.5Q2281 74 2265.5 130.5Q2250 187 2250 252Q2250 380 2291.0 482.0Q2332 584 2400.0 655.5Q2468 727 2555.5 765.0Q2643 803 2737 803Q2779 803 2805.0 780.0Q2831 757 2831 717Q2831 691 2825.5 680.5Q2820 670 2805 670Q2791 670 2776.0 672.0Q2761 674 2745 674Q2687 674 2627.0 648.5Q2567 623 2518.5 570.5Q2470 518 2439.0 437.5Q2408 357 2408 246Q2408 165 2439.0 121.5Q2470 78 2524 78Q2566 78 2594.0 109.5Q2622 141 2639 184V500Q2639 515 2637.5 525.0Q2636 535 2634.5 542.0Q2633 549 2632.0 554.5Q2631 560 2631 565Q2631 581 2646.5 590.5Q2662 600 2684 600Q2735 600 2765.0 573.5Q2795 547 2795 510V172Q2795 155 2799.0 138.5Q2803 122 2811.0 108.5Q2819 95 2832.5 86.5Q2846 78 2864 78Z"/><path d="M3010 682Q3010 711 3005.5 724.0Q3001 737 3001 748Q3001 763 3017.0 772.5Q3033 782 3055 782Q3106 782 3135.5 755.5Q3165 729 3165 692V600Q3186 643 3210.5 680.0Q3235 717 3263.5 744.5Q3292 772 3324.5 787.5Q3357 803 3395 803Q3446 803 3479.0 784.0Q3512 765 3531.0 735.0Q3550 705 3557.5 668.0Q3565 631 3565 596V172Q3565 165 3566.0 149.5Q3567 134 3572.0 118.0Q3577 102 3587.5 90.0Q3598 78 3618 78Q3649 78 3671.5 100.0Q3694 122 3710.5 155.0Q3727 188 3737.5 226.5Q3748 265 3755 299Q3761 331 3775.0 345.5Q3789 360 3804 360Q3816 360 3829.0 352.5Q3842 345 3852.5 333.0Q3863 321 3869.5 306.0Q3876 291 3876 276Q3876 274 3876.0 271.0Q3876 268 3874 262Q3861 211 3838.5 155.0Q3816 99 3780.5 52.0Q3745 5 3696.0 -26.0Q3647 -57 3581 -57Q3540 -57 3508.5 -41.5Q3477 -26 3454.5 0.0Q3432 26 3420.5 61.0Q3409 96 3409 135V551Q3409 575 3408.0 596.0Q3407 617 3402.5 633.0Q3398 649 3389.5 658.5Q3381 668 3366 668Q3344 668 3312.0 638.0Q3280 608 3249.0 560.0Q3218 512 3194.5 451.5Q3171 391 3165 330V31Q3165 16 3164.5 0.5Q3164 -15 3158.5 -27.5Q3153 -40 3141.5 -48.5Q3130 -57 3108 -57Q3093 -57 3075.5 -53.5Q3058 -50 3043.5 -40.5Q3029 -31 3019.5 -13.5Q3010 4 3010 33Z"/></g></svg>',
  };
  const wordmark = (cls) => {
    const l = isEn() ? 'en' : 'ar';
    return `<span class="wordmark ${cls || ''}" role="img" aria-label="ميزان">${WORDMARK[l]}</span>`;
  };

  const h = (v) => String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const money = (cents) => nf.format(Math.round(Number(cents) || 0) / 100);
  const isEn = () => document.documentElement.getAttribute('lang') === 'en';
  const moneyHtml = (cents, cls) => `<span class="money ${cls || ''}">${money(cents)}<span class="cur">${isEn() ? 'EGP' : 'ج.م'}</span></span>`;
  const EN_NOUN = { 'مهندس': ['engineer', 'engineers'], 'مهندسين': ['engineer', 'engineers'], 'دفعة': ['payment', 'payments'], 'دفعات': ['payment', 'payments'], 'مصروف': ['expense', 'expenses'], 'مصروفين': ['expense', 'expenses'], 'مصروفات': ['expense', 'expenses'], 'حركة': ['movement', 'movements'], 'حركات': ['movement', 'movements'], 'كود': ['code', 'codes'], 'شخص': ['person', 'people'], 'أشخاص': ['person', 'people'], 'سجل': ['record', 'records'], 'سجلات': ['record', 'records'], 'يوم': ['day', 'days'], 'أيام': ['day', 'days'], 'عامل': ['worker', 'workers'], 'عمال': ['worker', 'workers'], 'مشروع': ['project', 'projects'], 'مشاريع': ['project', 'projects'], 'فاتورة': ['invoice', 'invoices'], 'فواتير': ['invoice', 'invoices'] };
  function countOf(n, forms) {
    const v = Number(n) || 0;
    if (isEn()) {
      const pair = EN_NOUN[forms[0]] || [forms[0], forms[0]];
      return `${v} ${v === 1 ? pair[0] : pair[1]}`;
    }
    if (v === 1) return `1 ${forms[0]}`;
    if (v === 2) return forms[1];
    if (v >= 3 && v <= 10) return `${v} ${forms[2]}`;
    return `${v} ${forms[3]}`;
  }
  const TZ = 'Africa/Cairo';
  let _fmt = null, _fmtLang = '';
  function fmts() {
    const l = isEn() ? 'en' : 'ar';
    if (_fmt && _fmtLang === l) return _fmt;
    const loc = l === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn-ca-gregory';
    _fmt = {
      d: new Intl.DateTimeFormat(loc, { timeZone: TZ, day: 'numeric', month: 'short' }),
      dl: new Intl.DateTimeFormat(loc, { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }),
      t: new Intl.DateTimeFormat(loc, { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: true }),
    };
    _fmtLang = l;
    return _fmt;
  }
  const dateShort = (v) => (v ? fmts().d.format(new Date(v)) : '—');
  const dateLong = (v) => (v ? fmts().dl.format(new Date(v)) : '—');
  const dateTime = (v) => (v ? `${fmts().d.format(new Date(v))} — ${fmts().t.format(new Date(v))}` : '—');
  const initials = (n) => String(n || '').trim().split(/\s+/).slice(0, 2).map((p) => p.charAt(0)).join('') || '؟';
  const TONES = ['t1', 't2', 't3', 't4', 't5', 't6'];
  const tone = (n) => { let s = 0; for (const c of String(n || '')) s += c.codePointAt(0); return TONES[s % TONES.length]; };
  const avatar = (n, extra, media) => (media
    ? `<img class="avatar ${tone(n)} ${extra || ''}" data-media="${h(media)}" alt="${h(n)}">`
    : `<span class="avatar ${tone(n)} ${extra || ''}">${h(initials(n))}</span>`);
  const statusPill = (s) => `<span class="pill ${s === 'confirmed' ? 'pill-ok' : 'pill-warn'}">${s === 'confirmed' ? 'مؤكد' : 'مستني تأكيد'}</span>`;

  const MANAGER_NAV = [
    { href: '#/dashboard', label: 'لوحة التحكم', icon: 'grid', key: 'dashboard' },
    { href: '#/engineers', label: 'الفريق', icon: 'users', key: 'engineers' },
    { href: '#/projects', label: 'المشاريع', icon: 'grid', key: 'projects' },
    { href: '#/payments', label: 'الدفعات', icon: 'receipt', key: 'payments' },
    { href: '#/analytics', label: 'التحليلات', icon: 'chart', key: 'analytics' },
    { href: '#/expenses', label: 'المصروفات', icon: 'bag', key: 'expenses' },
    { href: '#/archive', label: 'الأرشيف', icon: 'bag', key: 'archive' },
    { href: '#/settings', label: 'الإعدادات', icon: 'settings', key: 'settings' },
  ];
  const ADMIN_NAV = [
    { href: '#/admin', label: 'الداشبورد', icon: 'chart', key: 'admin' },
    { href: '#/admin/managers', label: 'المدراء', icon: 'key', key: 'admin-managers' },
    { href: '#/archive', label: 'الأرشيف', icon: 'bag', key: 'archive' },
    { href: '#/security', label: 'سجل الأمان', icon: 'lock', key: 'security' },
  ];
  const ENGINEER_NAV = [
    { href: '#/me', label: 'الرئيسية', icon: 'home', key: 'home' },
    { href: '#/engineers', label: 'الفريق', icon: 'users', key: 'engineers' },
    { href: '#/me/payments', label: 'الدفعات', icon: 'receipt', key: 'payments' },
    { href: '#/me/expenses', label: 'المصروفات', icon: 'bag', key: 'expenses' },
    { href: '#/archive', label: 'الأرشيف', icon: 'bag', key: 'archive' },
    { href: '#/settings', label: 'الإعدادات', icon: 'settings', key: 'settings' },
  ];
  const ENGINEER_NAV_SOLO = [
    { href: '#/me', label: 'الرئيسية', icon: 'home', key: 'home' },
    { href: '#/me/payments', label: 'الدفعات', icon: 'receipt', key: 'payments' },
    { href: '#/me/expenses', label: 'المصروفات', icon: 'bag', key: 'expenses' },
    { href: '#/settings', label: 'الإعدادات', icon: 'settings', key: 'settings' },
  ];

  function subtreeIds(list, id) {
    const out = [];
    const stack = [String(id)];
    const seen = {};
    while (stack.length) {
      const cur = stack.pop();
      (list || []).forEach((p) => {
        if (String(p.parent_id || '') === cur && !seen[p.id]) { seen[p.id] = 1; out.push(p.id); stack.push(String(p.id)); }
      });
    }
    return out;
  }

  // العهدة: اللي استلمه الشخص ناقص اللي دفعه للناس اللي تحته
  function floatOf(state, id, projectId) {
    const sum = (arr) => arr.reduce((s, x) => s + Number(x.amount_cents || 0), 0);
    const kids = subtreeIds(state.engineers || [], id);
    const pid = projectId || null;
    const inProj = (p) => !pid || String(p.project_id) === String(pid);
    const recv = (state.payments || []).filter((p) => String(p.engineer_id) === String(id) && inProj(p));
    const spent = (state.payments || []).filter((p) => kids.some((k) => String(k) === String(p.engineer_id)) && inProj(p));
    const isConf = (p) => p.status === 'confirmed';
    // العهدة = المؤكد بس: اللي المستلم أكده داخل، ناقص اللي الناس اللي تحته أكدوا استلامه
    const received = sum(recv.filter(isConf));
    const spentSum = sum(spent.filter(isConf));
    const pendingIn = sum(recv.filter((p) => !isConf(p)));
    const pendingOut = sum(spent.filter((p) => !isConf(p)));
    return {
      received,
      pending: pendingIn,
      spent: spentSum,
      inHand: received - spentSum,
      pendingIn,
      pendingOut,
      kids: kids.length,
    };
  }

  /* سطر «مستني تأكيد» اللي بيتعرض جنب العهدة من غير ما يغيّر الرقم */
  function floatPending(f) {
    if (!f || (!f.pendingIn && !f.pendingOut)) return '';
    return `<div class="float-note">${icon('clock', 'ico-xs')} مستني تأكيد: <b>${money(f.pendingIn)}</b> داخل، <b>${money(f.pendingOut)}</b> خارج — مش داخل في «في اليد».</div>`;
  }

  const prefs = () => ({
    prefTheme: (document.documentElement.getAttribute('data-theme') || 'light'),
    prefLang: (document.documentElement.getAttribute('lang') || 'ar'),
  });

  function shell(user, active, content, flashMsg, opts) {
    const { prefTheme, prefLang } = prefs();
    const unread = opts && opts.unread ? opts.unread : 0;
    const count = unread > 9 ? '9+' : String(unread);
    const badge = unread ? `<span class="bell-badge" data-bell-badge aria-hidden="true">${count}</span>` : '<span class="bell-badge" data-bell-badge aria-hidden="true" hidden></span>';
    const bellName = unread ? `الإشعارات — ${count} غير مقروء` : 'الإشعارات';
    const bell = `<a class="bell-btn" href="#/notifications" aria-label="${bellName}" title="الإشعارات">${icon('bell', 'ico')}${badge}</a>`;
    const isAdmin = user.role === 'super_admin';
    const isManager = user.role === 'manager' || isAdmin;
    const isLaborer = user.role === 'laborer';
    const LABORER_NAV = [
      { href: '#/me', label: 'الرئيسية', icon: 'home', key: 'home' },
      { href: '#/settings', label: 'الإعدادات', icon: 'settings', key: 'settings' },
    ];
    const hasTeam = !!(opts && opts.hasTeam);
    const nav = isAdmin ? ADMIN_NAV.concat(MANAGER_NAV) : (isManager ? MANAGER_NAV : (isLaborer ? LABORER_NAV : (hasTeam ? ENGINEER_NAV : ENGINEER_NAV_SOLO)));
    const role = isAdmin ? 'مسؤول التطبيق' : (isManager ? 'مدير المشروعات' : (isLaborer ? 'عامل' : 'مهندس'));
    const home = isManager ? '#/dashboard' : '#/me';
    const quick = isManager ? '#/payments/new' : (hasTeam ? '#/me/expenses/new' : '');
    return `
    <div class="shell has-shell">
      <aside class="sidebar">
        <a class="brand" href="${home}"><img class="brand-logo" src="./favicon.svg" alt="ميزان" width="40" height="40">
          <span class="brand-text">${wordmark('wm-md')}<small>حسابات الفريق</small></span></a>
        <nav class="nav">${nav.map((i) => `<a class="nav-link ${active === i.key ? 'is-active' : ''}" href="${i.href}">${icon(i.icon, 'ico')}<span>${h(i.label)}</span></a>`).join('')}</nav>
        <div class="sidebar-foot">
          <div class="foot-row">
          <a class="user-chip" href="#/settings">${avatar(user.name, 'sm', user.avatar_path ? 'avatars/' + user.avatar_path : '')}<div class="user-chip-text"><strong>${h(user.name)}</strong><small>${role}</small></div></a>
          ${bell}
          </div>
        </div>
      </aside>
      <div class="main">
        <header class="topbar">
          <a class="topbar-brand" href="${home}"><img class="brand-logo sm" src="./favicon.svg" alt="ميزان" width="28" height="28">${wordmark('wm-sm')}</a>
          <span class="topbar-spacer"></span>
          ${bell}
        </header>
        <main class="page">
          ${flashMsg ? `<div class="flash${opts && opts.flashWarn ? ' is-warn' : ''}">${icon(opts && opts.flashWarn ? 'alert' : 'check', 'ico')}<span>${h(flashMsg)}</span></div>` : ''}
          ${content}
        </main>
      </div>
    </div>
    <nav class="bottomnav${nav.length > 5 ? ' many' : ''}${nav.length > 8 ? ' is-crowded' : ''}">${nav.map((i) => `<a class="tab ${active === i.key ? 'is-active' : ''}" href="${i.href}">${icon(i.icon, 'ico')}<span>${h(i.label)}</span></a>`).join('')}</nav>
    ${active === 'settings' || !quick ? '' : `<a class="fab" href="${quick}" aria-label="إضافة">${icon('plus', 'ico')}</a>`}`;
  }

  const pageHead = (o) => `<div class="page-head"><div>${o.eyebrow ? `<span class="eyebrow">${h(o.eyebrow)}</span>` : ''}<h1>${h(o.title)}</h1>${o.subtitle ? `<p class="sub">${h(o.subtitle)}</p>` : ''}</div>${o.actions ? `<div class="page-actions">${o.actions}</div>` : ''}</div>`;
  const kpi = (o) => `<div class="kpi ${o.tone || 'k1'}"><div class="kpi-top"><span class="kpi-label">${h(o.label)}</span><span class="kpi-ico">${icon(o.iconName || 'receipt', 'ico')}</span></div><div class="kpi-value">${o.value}</div>${o.sub ? `<div class="kpi-sub">${o.sub}</div>` : ''}</div>`;
  const empty = (o) => `<div class="empty"><span class="empty-ico">${icon(o.iconName || 'receipt', 'ico')}</span><strong>${h(o.title)}</strong>${o.text ? `<p>${h(o.text)}</p>` : ''}${o.action || ''}</div>`;

  function bars(points, uid) {
    const max = Math.max(1, ...points.map((p) => p.value));
    const T = (x) => (window.I18N ? window.I18N.tr(x) : x);
    const unit = isEn() ? 'EGP' : 'ج.م';
    const sep = isEn() ? ', ' : '، ';
    const name = (isEn() ? 'Bar chart: ' : 'رسم بياني بالأعمدة: ') + points.map((p) => `${T(p.label)} ${money(p.value)} ${unit}`).join(sep);
    return `<div class="barchart" role="img" aria-label="${h(name)}">${points.map((p) => {
      const pct = p.value > 0 ? Math.max((p.value / max) * 100, 3) : 0;
      return `<div class="bc-col"><div class="bc-track">${p.value > 0 ? `<span class="bc-bar" style="height:${pct.toFixed(1)}%"><span class="bc-val">${money(p.value)}</span></span>` : ''}</div><span class="bc-lbl">${h(p.label)}</span></div>`;
    }).join('')}</div>`;
  }
  function donut(segments, centerValue, centerLabel) {
    const size = 168, stroke = 22, r = (size - stroke) / 2, c = 2 * Math.PI * r;
    const total = segments.reduce((s, x) => s + x.value, 0) || 1;
    let off = 0;
    const rings = segments.filter((s) => s.value > 0).map((s) => {
      const len = (s.value / total) * c;
      const seg = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${s.color}" stroke-width="${stroke}" stroke-dasharray="${Math.max(len - 2, 0.5).toFixed(2)} ${(c - len + 2).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>`;
      off += len;
      return seg;
    }).join('');
    const T = (x) => (window.I18N ? window.I18N.tr(x) : x);
    const unit = isEn() ? 'EGP' : 'ج.م';
    const sep = isEn() ? ', ' : '، ';
    const name = (isEn() ? 'Pie chart: ' : 'رسم دائري: ') + segments.map((x) => `${T(x.label)} ${money(x.value)} ${unit}`).join(sep)
      + (isEn() ? ` — total ${money(centerValue)} ${unit} ${T(centerLabel)}` : ` — الإجمالي ${money(centerValue)} ج.م ${centerLabel}`);
    return `<div class="donut-wrap" role="img" aria-label="${h(name)}"><svg class="donut" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#eef2f6" stroke-width="${stroke}"/>${rings}</svg><div class="donut-center"><span class="donut-total">${money(centerValue)}</span><span class="donut-sub">${h(centerLabel)}</span></div></div>`;
  }

  window.UI = { METHODS, icon, h, money, moneyHtml, countOf, subtreeIds, floatOf, floatPending, dateShort, dateLong, dateTime, avatar, statusPill, shell, pageHead, kpi, empty, bars, donut, wordmark, isEn, MANAGER_NAV, ENGINEER_NAV, ENGINEER_NAV_SOLO, ADMIN_NAV };
})();
