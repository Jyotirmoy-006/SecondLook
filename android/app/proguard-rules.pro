# kotlinx.serialization keeps generated serializers via its own consumer rules.
# Keep our @Serializable models' companion serializers explicitly for safety.
-keepclassmembers class app.secondlook.guard.net.** {
    *** Companion;
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class app.secondlook.guard.net.**$$serializer { *; }
