# GULP! לאנדרואיד

[הורדת קובץ ההתקנה Gulp.apk](https://github.com/vldsam95/Hole-Game/releases/latest/download/Gulp.apk)

משחק תלת־ממדי בעברית עם תשע מפות, מרוץ נקודות, הישרדות וניקוי חופשי. המשחק פועל במצב לא מקוון ומיועד ל־Android 8 ומעלה עם Android System WebView עדכני ותמיכה ב־WebGL.

משחקים לרוחב. גררו על המסך כדי לנוע והרימו את האצבע כדי לעצור. התחילו בחפצים קטנים ועצרו מתחת לחפצים שגודלם קרוב לגודל הפתח. לחצן החזרה משהה את המשחק.

## בנייה ב־Windows

נדרשים JDK 17 ב־PATH, פלטפורמת Android SDK 35 וכלי Build Tools 35.0.0. הגדירו את ANDROID_HOME לתיקיית ה־SDK. לצורך חתימה עצמאית הכינו תיקייה פרטית המכילה מפתח PKCS12 בשם `gulp-release.p12` עם הכינוי `gulp` והגדירו את הסיסמה במשתנה הסביבה `GULP_KEY_PASS`.

```powershell
.\build.ps1 -SigningDir C:\Keys\Gulp
```

הסקריפט בונה את הקובץ `build\Gulp.apk` ומאמת את החתימה. לעדכון התקנה קיימת נדרשת חתימה באותו מפתח.
