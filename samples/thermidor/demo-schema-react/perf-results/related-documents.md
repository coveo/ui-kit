# Related documents prototype: measurements

Medians of 5 runs, Chromium, 1440×900, production build with React's profiling build.

## Payload (the related-documents state event)

| Scenario                | Documents | State event | State event (gzip) | of which `metadata` | Whole turn response |
| ----------------------- | --------- | ----------- | ------------------ | ------------------- | ------------------- |
| Research card, 10 docs  | 10        | 3.4 kB      | 970 B              | 1009 B              | 4.9 kB              |
| Research card, 50 docs  | 50        | 13.9 kB     | 1.9 kB             | 4.9 kB              | 15.4 kB             |
| Research card, 100 docs | 100       | 27.1 kB     | 2.8 kB             | 9.9 kB              | 28.6 kB             |
| Comparison 2 × 10 docs  | 20        | 6.0 kB      | 1.2 kB             | 2.0 kB              | 7.7 kB              |
| Comparison 2 × 50 docs  | 100       | 27.0 kB     | 3.0 kB             | 9.9 kB              | 28.6 kB             |
| Comparison 2 × 100 docs | 200       | 53.5 kB     | 4.8 kB             | 20.0 kB             | 55.1 kB             |
| Comparison 3 × 10 docs  | 30        | 8.9 kB      | 1.5 kB             | 3.0 kB              | 10.5 kB             |
| Comparison 3 × 50 docs  | 150       | 40.3 kB     | 4.0 kB             | 14.8 kB             | 41.9 kB             |
| Comparison 3 × 100 docs | 300       | 79.8 kB     | 6.7 kB             | 29.8 kB             | 81.4 kB             |
| Comparison 4 × 10 docs  | 40        | 11.7 kB     | 1.8 kB             | 4.0 kB              | 13.3 kB             |
| Comparison 4 × 50 docs  | 200       | 53.5 kB     | 5.0 kB             | 19.7 kB             | 55.1 kB             |
| Comparison 4 × 100 docs | 400       | 106.2 kB    | 8.6 kB             | 39.8 kB             | 107.9 kB            |

## Render

React render: Profiler `actualDuration` of the related-documents subtree. Render to paint: from that subtree starting to render to the paint of its last commit. Long tasks: count / longest, in ms, from the prompt to the settled render. Expand all (grouped only): React render / render to paint, in ms, when every group opens at once.

| Scenario                | Layout  | CPU | React render (ms) | Render to paint (ms) | Long tasks | CLS   | DOM elements added | Expand all (ms) |
| ----------------------- | ------- | --- | ----------------- | -------------------- | ---------- | ----- | ------------------ | --------------- |
| Research card, 10 docs  | list    | 1×  | 0.6               | 5.8                  | 0 / 0.0    | 0.000 | 112                | —               |
| Research card, 10 docs  | list    | 4×  | 1.9               | 18.8                 | 0 / 0.0    | 0.000 | 113                | —               |
| Research card, 10 docs  | grouped | 1×  | 0.4               | 5.4                  | 0 / 0.0    | 0.000 | 50                 | 2.0 / 12.3      |
| Research card, 10 docs  | grouped | 4×  | 1.0               | 18.2                 | 0 / 0.0    | 0.000 | 51                 | 2.9 / 18.3      |
| Research card, 50 docs  | list    | 1×  | 1.5               | 8.4                  | 0 / 0.0    | 0.000 | 472                | —               |
| Research card, 50 docs  | list    | 4×  | 4.3               | 32.0                 | 0 / 0.0    | 0.000 | 473                | —               |
| Research card, 50 docs  | grouped | 1×  | 0.4               | 5.3                  | 0 / 0.0    | 0.000 | 66                 | 2.8 / 14.0      |
| Research card, 50 docs  | grouped | 4×  | 1.5               | 19.3                 | 0 / 0.0    | 0.000 | 67                 | 5.9 / 28.5      |
| Research card, 100 docs | list    | 1×  | 2.7               | 11.3                 | 0 / 0.0    | 0.000 | 922                | —               |
| Research card, 100 docs | list    | 4×  | 6.8               | 40.6                 | 0 / 0.0    | 0.000 | 923                | —               |
| Research card, 100 docs | grouped | 1×  | 0.4               | 5.4                  | 0 / 0.0    | 0.000 | 66                 | 4.2 / 18.4      |
| Research card, 100 docs | grouped | 4×  | 1.2               | 21.3                 | 0 / 0.0    | 0.000 | 67                 | 7.9 / 34.6      |
| Comparison 2 × 10 docs  | list    | 1×  | 1.3               | 11.2                 | 0 / 0.0    | 0.000 | 223                | —               |
| Comparison 2 × 10 docs  | list    | 4×  | 3.3               | 34.0                 | 0 / 0.0    | 0.000 | 224                | —               |
| Comparison 2 × 10 docs  | grouped | 1×  | 0.5               | 8.0                  | 0 / 0.0    | 0.000 | 99                 | 2.0 / 12.2      |
| Comparison 2 × 10 docs  | grouped | 4×  | 1.5               | 26.4                 | 0 / 0.0    | 0.000 | 100                | 4.3 / 23.7      |
| Comparison 2 × 50 docs  | list    | 1×  | 3.5               | 17.1                 | 0 / 0.0    | 0.000 | 943                | —               |
| Comparison 2 × 50 docs  | list    | 4×  | 6.9               | 48.7                 | 0 / 0.0    | 0.000 | 944                | —               |
| Comparison 2 × 50 docs  | grouped | 1×  | 0.8               | 9.8                  | 0 / 0.0    | 0.000 | 131                | 4.1 / 19.2      |
| Comparison 2 × 50 docs  | grouped | 4×  | 1.7               | 29.9                 | 0 / 0.0    | 0.000 | 132                | 7.9 / 38.3      |
| Comparison 2 × 100 docs | list    | 1×  | 4.2               | 21.4                 | 0 / 0.0    | 0.000 | 1843               | —               |
| Comparison 2 × 100 docs | list    | 4×  | 10.3              | 63.2                 | 1 / 50.0   | 0.000 | 1844               | —               |
| Comparison 2 × 100 docs | grouped | 1×  | 0.8               | 9.4                  | 0 / 0.0    | 0.000 | 131                | 6.2 / 25.1      |
| Comparison 2 × 100 docs | grouped | 4×  | 1.6               | 30.4                 | 0 / 0.0    | 0.000 | 132                | 12.3 / 52.5     |
| Comparison 3 × 10 docs  | list    | 1×  | 1.7               | 12.3                 | 0 / 0.0    | 0.000 | 324                | —               |
| Comparison 3 × 10 docs  | list    | 4×  | 3.7               | 35.8                 | 0 / 0.0    | 0.000 | 325                | —               |
| Comparison 3 × 10 docs  | grouped | 1×  | 0.7               | 9.7                  | 0 / 0.0    | 0.000 | 134                | 2.7 / 15.2      |
| Comparison 3 × 10 docs  | grouped | 4×  | 1.2               | 28.9                 | 0 / 0.0    | 0.000 | 135                | 4.1 / 25.9      |
| Comparison 3 × 50 docs  | list    | 1×  | 3.4               | 19.5                 | 0 / 0.0    | 0.000 | 1404               | —               |
| Comparison 3 × 50 docs  | list    | 4×  | 10.0              | 57.8                 | 0 / 0.0    | 0.000 | 1405               | —               |
| Comparison 3 × 50 docs  | grouped | 1×  | 0.8               | 9.9                  | 0 / 0.0    | 0.000 | 186                | 5.0 / 23.2      |
| Comparison 3 × 50 docs  | grouped | 4×  | 2.1               | 31.9                 | 0 / 0.0    | 0.000 | 187                | 9.5 / 44.4      |
| Comparison 3 × 100 docs | list    | 1×  | 5.9               | 26.2                 | 0 / 0.0    | 0.000 | 2754               | —               |
| Comparison 3 × 100 docs | list    | 4×  | 15.2              | 80.2                 | 2 / 61.0   | 0.000 | 2755               | —               |
| Comparison 3 × 100 docs | grouped | 1×  | 0.8               | 10.2                 | 0 / 0.0    | 0.000 | 186                | 7.6 / 28.9      |
| Comparison 3 × 100 docs | grouped | 4×  | 2.4               | 33.4                 | 0 / 0.0    | 0.000 | 187                | 14.2 / 72.1     |
| Comparison 4 × 10 docs  | list    | 1×  | 1.8               | 12.9                 | 0 / 0.0    | 0.000 | 425                | —               |
| Comparison 4 × 10 docs  | list    | 4×  | 4.7               | 39.3                 | 0 / 0.0    | 0.000 | 426                | —               |
| Comparison 4 × 10 docs  | grouped | 1×  | 0.7               | 9.9                  | 0 / 0.0    | 0.000 | 173                | 2.8 / 15.9      |
| Comparison 4 × 10 docs  | grouped | 4×  | 1.9               | 30.3                 | 0 / 0.0    | 0.000 | 174                | 5.7 / 30.9      |
| Comparison 4 × 50 docs  | list    | 1×  | 4.1               | 21.7                 | 0 / 0.0    | 0.000 | 1865               | —               |
| Comparison 4 × 50 docs  | list    | 4×  | 11.1              | 65.9                 | 1 / 51.0   | 0.000 | 1866               | —               |
| Comparison 4 × 50 docs  | grouped | 1×  | 0.9               | 10.0                 | 0 / 0.0    | 0.000 | 237                | 5.9 / 27.8      |
| Comparison 4 × 50 docs  | grouped | 4×  | 2.6               | 34.2                 | 0 / 0.0    | 0.000 | 238                | 12.5 / 55.4     |
| Comparison 4 × 100 docs | list    | 1×  | 6.9               | 29.5                 | 0 / 0.0    | 0.000 | 3665               | —               |
| Comparison 4 × 100 docs | list    | 4×  | 18.3              | 94.3                 | 2 / 66.0   | 0.000 | 3666               | —               |
| Comparison 4 × 100 docs | grouped | 1×  | 0.9               | 10.0                 | 0 / 0.0    | 0.000 | 241                | 10.0 / 36.1     |
| Comparison 4 × 100 docs | grouped | 4×  | 2.7               | 35.7                 | 0 / 0.0    | 0.000 | 242                | 19.9 / 94.0     |
