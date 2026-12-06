package app.secondlook.guard.core

/** Small LRU cache with expiry. Used to skip duplicate notifications and repeat link checks. */
class TtlCache<K : Any, V : Any>(
    private val maxEntries: Int,
    private val ttlMillis: Long,
    private val clock: () -> Long = System::currentTimeMillis,
) {
    private data class Entry<V>(val value: V, val at: Long)

    private val map = object : LinkedHashMap<K, Entry<V>>(16, 0.75f, true) {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<K, Entry<V>>): Boolean = size > maxEntries
    }

    @Synchronized
    fun get(key: K): V? {
        val e = map[key] ?: return null
        if (clock() - e.at > ttlMillis) {
            map.remove(key)
            return null
        }
        return e.value
    }

    @Synchronized
    fun put(key: K, value: V) {
        map[key] = Entry(value, clock())
    }

    /** Returns true the first time a key is seen within the TTL. */
    @Synchronized
    fun firstSeen(key: K, value: V): Boolean {
        if (get(key) != null) return false
        put(key, value)
        return true
    }
}
