# Proposed Play Console answers (draft)

These are suggestions based on what the app does. The declarations are legal
statements, so the account owner should read each one before submitting it.

## Data safety
| Question | Proposed answer | Why |
|---|---|---|
| Does the app collect or share any user data types? | No | Google counts data as collected only when it leaves the phone. The app has no internet permission, and data read from Health Connect stays on the phone |
| Privacy policy | Required even so | Needs the public link |

This must be updated before Google Drive backup is released.

## Health apps declaration
| Feature | Proposed | Why |
|---|---|---|
| Activity and Fitness | Yes | Steps, active minutes, calories, heart rate |
| Nutrition and Weight Management | Yes | Food and drink log |
| Stress Management, Relaxation, Mental Acuity | Yes | Stress, mood, breathing exercises |
| Diseases and Conditions Management | **Your decision; I suggest yes** | Google does not say where a blood pressure or glucose diary belongs. This is the closest match |
| Medical Device Apps | No | It is a diary and is not regulated as a device |
| Health research | No | |

## Health Connect permissions
Google asks for a reason for each type, and reviews them. All are read only.
The app asks for no write, background or older-history access.

| Permission (`android.permission.health.`) | Suggested reason |
|---|---|
| `READ_STEPS` | Shows daily and hourly steps against the user's step goal |
| `READ_ACTIVE_CALORIES_BURNED` | Shows calories burned against the user's daily goal |
| `READ_EXERCISE` | Adds up workout time to show active minutes against the user's goal |
| `READ_HEART_RATE` | Shows hourly average heart rate and its history chart |
| `READ_BLOOD_PRESSURE` | Adds readings from the user's monitor to their blood pressure history |
| `READ_BLOOD_GLUCOSE` | Adds readings from the user's meter to their glucose history |
| `READ_OXYGEN_SATURATION` | Adds readings to the user's blood oxygen history |
| `READ_HYDRATION` | Counts drinks logged in other apps toward the daily water goal |
| `READ_NUTRITION` | Adds meals logged in other apps to the food log and daily calories eaten |

Google's pages do not say whether internal testing needs this form first.
If Play Console asks for it, it needs the public privacy policy link.

## Other declarations
| Form | Proposed answer |
|---|---|
| Ads | No ads |
| App access | Everything is available without a login |
| Target audience | 18 and over. The app is not designed for children |
| Content rating | Answer no to violence, sexual content, gambling, user communication and location sharing |
| News, government, financial features | No |
| Advertising ID | Not used |

Play Console may show other forms. Check any that are not listed here.
