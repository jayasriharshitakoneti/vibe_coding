class Cache {
  constructor(maxSize = 100, defaultTTL = 60000, storageKey = 'cache_storage') {
    this.maxSize = maxSize;
    this.defaultTTL = defaultTTL;
    this.storageKey = storageKey;
    this.cache = new Map();
    
    // Attempt to restore from storage
    this.restore();
    
    // Clean up expired items periodically (every 30 seconds)
    this.cleanupInterval = setInterval(() => this.cleanup(), 30000);
  }

  /**
   * Get a value from cache
   * Returns null if key doesn't exist or has expired
   */
  get(key) {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }
    
    // Check if expired
    if (Date.now() > entry.expiresAt) {
      this.delete(key);
      return null;
    }
    
    // Update last accessed time for LRU
    entry.lastAccessed = Date.now();
    this.persist();
    
    return entry.value;
  }

  /**
   * Set a value in cache with optional TTL
   * If cache is full, evicts LRU item
   */
  set(key, value, ttl = null) {
    const now = Date.now();
    const actualTTL = ttl !== null ? ttl : this.defaultTTL;
    
    // If key exists, update it
    if (this.cache.has(key)) {
      this.cache.set(key, {
        value,
        expiresAt: now + actualTTL,
        lastAccessed: now
      });
      this.persist();
      return true;
    }
    
    // Clean up expired items first
    this.cleanup();
    
    // If still at max capacity, evict LRU item
    if (this.cache.size >= this.maxSize) {
      this.evictLRU();
    }
    
    // Add new entry
    this.cache.set(key, {
      value,
      expiresAt: now + actualTTL,
      lastAccessed: now
    });
    
    this.persist();
    return true;
  }

  /**
   * Delete a specific key from cache
   */
  delete(key) {
    const deleted = this.cache.delete(key);
    if (deleted) {
      this.persist();
    }
    return deleted;
  }

  /**
   * Clear all entries from cache
   */
  clear() {
    this.cache.clear();
    this.persist();
  }

  /**
   * Get current cache size (after removing expired items)
   */
  size() {
    this.cleanup();
    return this.cache.size;
  }

  /**
   * Check if key exists and is not expired
   */
  has(key) {
    return this.get(key) !== null;
  }

  /**
   * Get all valid keys
   */
  keys() {
    this.cleanup();
    return Array.from(this.cache.keys());
  }

  /**
   * Remove expired items from cache
   * Returns number of items removed
   */
  cleanup() {
    const now = Date.now();
    let removed = 0;
    
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
        removed++;
      }
    }
    
    if (removed > 0) {
      this.persist();
    }
    
    return removed;
  }

  /**
   * Evict the least recently used item
   */
  evictLRU() {
    let lruKey = null;
    let oldestAccess = Infinity;
    
    for (const [key, entry] of this.cache.entries()) {
      if (entry.lastAccessed < oldestAccess) {
        oldestAccess = entry.lastAccessed;
        lruKey = key;
      }
    }
    
    if (lruKey !== null) {
      this.cache.delete(lruKey);
      console.log(`[Cache] Evicted LRU item: ${lruKey}`);
    }
  }

  /**
   * Persist cache to storage (in-memory for Claude artifacts)
   * In real environment, would use localStorage or fs
   */
  persist() {
    try {
      const data = {
        maxSize: this.maxSize,
        defaultTTL: this.defaultTTL,
        entries: Array.from(this.cache.entries())
      };
      
      // In-memory storage for Claude artifacts
      // In browser: localStorage.setItem(this.storageKey, JSON.stringify(data));
      // In Node.js: fs.writeFileSync(this.storageKey + '.json', JSON.stringify(data));
      this._inMemoryStorage = data;
      
    } catch (error) {
      // Handle storage errors (e.g., localStorage quota exceeded)
      console.error('[Cache] Persistence error:', error.message);
      
      // If storage is full, try to free up space by removing expired items
      if (error.name === 'QuotaExceededError') {
        this.cleanup();
        // Try again with cleaned cache
        try {
          const data = {
            maxSize: this.maxSize,
            defaultTTL: this.defaultTTL,
            entries: Array.from(this.cache.entries())
          };
          this._inMemoryStorage = data;
        } catch (retryError) {
          console.error('[Cache] Persistence failed after cleanup:', retryError.message);
        }
      }
    }
  }

  /**
   * Restore cache from storage
   */
  restore() {
    try {
      // In-memory storage for Claude artifacts
      // In browser: const data = JSON.parse(localStorage.getItem(this.storageKey));
      // In Node.js: const data = JSON.parse(fs.readFileSync(this.storageKey + '.json', 'utf8'));
      const data = this._inMemoryStorage;
      
      if (!data) {
        return;
      }
      
      this.maxSize = data.maxSize || this.maxSize;
      this.defaultTTL = data.defaultTTL || this.defaultTTL;
      this.cache = new Map(data.entries);
      
      // Clean up any expired items from restored cache
      const removed = this.cleanup();
      console.log(`[Cache] Restored from storage. Removed ${removed} expired items.`);
      
    } catch (error) {
      console.error('[Cache] Restore error:', error.message);
      // If restore fails, start with empty cache
      this.cache = new Map();
    }
  }

  /**
   * Get cache statistics
   */
  stats() {
    this.cleanup();
    
    const entries = Array.from(this.cache.values());
    const now = Date.now();
    
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      utilization: `${((this.cache.size / this.maxSize) * 100).toFixed(1)}%`,
      avgTTL: entries.length > 0 
        ? Math.round(entries.reduce((sum, e) => sum + (e.expiresAt - now), 0) / entries.length)
        : 0,
      oldestEntry: entries.length > 0
        ? Math.min(...entries.map(e => e.lastAccessed))
        : null
    };
  }

  /**
   * Cleanup interval on destroy
   */
  destroy() {
    clearInterval(this.cleanupInterval);
  }
}

// ============================================
// DEMONSTRATION & EXAMPLES
// ============================================

console.log('=== CACHE SYSTEM DEMO ===\n');

// Create cache: 5 items max, 5 second default TTL
const cache = new Cache(5, 5000);

console.log('1. BASIC SET/GET:');
cache.set('user:1', { name: 'Alice', age: 30 });
cache.set('user:2', { name: 'Bob', age: 25 });
console.log('Get user:1:', cache.get('user:1'));
console.log('Get user:2:', cache.get('user:2'));
console.log('Stats:', cache.stats());

console.log('\n2. CUSTOM TTL:');
cache.set('user:3', { name: 'Charlie', age: 35 }, 10000); // 10 second TTL
console.log('Set user:3 with 10s TTL');

console.log('\n3. CACHE FULL - LRU EVICTION:');
cache.set('user:4', { name: 'Diana', age: 28 });
cache.set('user:5', { name: 'Eve', age: 32 });
console.log('Cache is now full (5/5 items)');
console.log('Keys:', cache.keys());

// Access user:1 to make it recently used
cache.get('user:1');
console.log('Accessed user:1 (now most recently used)');

// Add new item - should evict user:2 (least recently used)
cache.set('user:6', { name: 'Frank', age: 29 });
console.log('Added user:6. User:2 evicted (LRU)');
console.log('Keys:', cache.keys());
console.log('User:2 exists?', cache.has('user:2'));

console.log('\n4. TTL EXPIRATION TEST:');
setTimeout(() => {
  console.log('--- After 6 seconds ---');
  console.log('User:1 (5s TTL) exists?', cache.has('user:1'));
  console.log('User:3 (10s TTL) exists?', cache.has('user:3'));
  console.log('Stats:', cache.stats());
}, 6000);

setTimeout(() => {
  console.log('\n--- After 11 seconds ---');
  console.log('User:3 (10s TTL) exists?', cache.has('user:3'));
  console.log('Final stats:', cache.stats());
  console.log('All keys:', cache.keys());
}, 11000);

console.log('\n5. EDGE CASES:');
console.log('Get non-existent key:', cache.get('user:999'));
console.log('Delete user:4:', cache.delete('user:4'));
console.log('Size after delete:', cache.size());

console.log('\n=== DEMO COMPLETE ===');
console.log('Watch console for TTL expiration updates...\n');