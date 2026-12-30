# تطبيق أندرويد: ألعاب Code for You

تطبيق بيعرض ألعاب `../code-for-you-games` من جوّه الموبايل، من غير إنترنت ولا أذونات. أي تعديل في الألعاب بيدخل التطبيق مع أول build.

- رقم التطبيق: `com.codeforyou.games`، من أندرويد 8 وطالع.
- البناء: `gradle assembleRelease` للـ APK، و`gradle bundleRelease` لملف Google Play. محتاج JDK 17+ وGradle 8.13+ وAndroid SDK 36.
- قبل أي تحديث، زوّد `versionCode` في `app/build.gradle`.
- التوقيع: حط `keystore.properties` هنا وفيه `storeFile` و`storePassword` و`keyAlias`. الملف والمفتاح مش على GitHub عن قصد.
- فولدر `store` فيه أيقونة وصور صفحة المتجر.
