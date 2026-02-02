// ============================================
// HIGH-PERFORMANCE LRU CACHE WITH TTL
// ============================================

/**
 * Cache implementation using:
 * - Map for O(1) key lookups
 * - Doubly Linked List for O(1) LRU operations
 * - localStorage/fs persistence with debouncing
 * 
 * Time Complexity:
 * - get(): O(1)
 * - set(): O(1) 
 * - delete(): O(1)
 */
class Cache {
  constructor(maxSize, defaultTTL = 60000, options = {}) {
    if (maxSize <= 0) {
      throw new Error('maxSize must be greater than 0');
    }
    
    this.maxSize = maxSize;
    this.defaultTTL = defaultTTL;
    this.map = new Map();
    
    // Doubly linked list pointers
    this.head = null; // Most recently used
    this.tail = null; // Least recently used
    
    // Statistics tracking
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
    this.expirations = 0;
    
    // Persistence settings
    this.storageKey = options.storageKey || 'cache_storage';
    this.debounceDelay = options.debounceDelay || 500;
    this.cleanupInterval = options.cleanupInterval || 10000;
    this.debounceTimer = null;
    this.cleanupTimer = null;
    this.inMemoryMode = false;
    
    // Detect environment (browser vs Node.js)
    this.isBrowser = typeof window !== 'undefined' && typeof localStorage !== 'undefined';
    this.isNode = typeof process !== 'undefined' && process.versions && process.versions.node;
    
    // Load fs module for Node.js
    if (this.isNode) {
      this.fs = require('fs');
      this.path = require('path');
      this.storageFile = this.path.join(process.cwd(), `${this.storageKey}.json`);
    }
    
    // Restore from storage
    this.restore();
    
    // Start background cleanup
    this.startCleanup();
  }

  /**
   * Get value from cache - O(1)
   * Updates access time and moves to head (most recent)
   */
  get(key) {
    // Validate key
    if (key === null || key === undefined) {
      console.error('[Cache] Invalid key: null or undefined');
      return null;
    }

    const entry = this.map.get(key);
    
    if (!entry) {
      this.misses++;
      return null;
    }
    
    // Check expiration
    if (entry.expiresAt !== null && Date.now() > entry.expiresAt) {
      this.delete(key);
      this.expirations++;
      this.misses++;
      return null;
    }
    
    // Update access time and move to head (most recently used)
    entry.lastAccessed = Date.now();
    this.moveToHead(entry);
    this.hits++;
    
    return entry.value;
  }

  /**
   * Set value in cache - O(1)
   * Handles updates, eviction, and TTL
   */
  set(key, value, ttl) {
    // Validate key
    if (key === null || key === undefined) {
      console.error('[Cache] Invalid key: null or undefined');
      return;
    }

    const now = Date.now();
    let actualTTL = ttl !== undefined ? ttl : this.defaultTTL;
    
    // Handle TTL edge cases
    if (actualTTL !== null && actualTTL <= 0) {
      // Immediately expired - don't cache
      return;
    }
    
    const expiresAt = actualTTL !== null ? now + actualTTL : null;

    // Case 1: Key already exists - update it
    if (this.map.has(key)) {
      const entry = this.map.get(key);
      entry.value = value;
      entry.expiresAt = expiresAt;
      entry.lastAccessed = now;
      this.moveToHead(entry);
      this.debouncedPersist();
      return;
    }

    // Case 2: Cache is full - need to make space
    if (this.map.size >= this.maxSize) {
      // First try cleaning expired items
      this.cleanup();
      
      // If still full, evict LRU (tail)
      if (this.map.size >= this.maxSize) {
        this.evictLRU();
      }
    }

    // Case 3: Add new entry at head (most recent)
    const newEntry = {
      key,
      value,
      expiresAt,
      lastAccessed: now,
      createdAt: now,
      prev: null,
      next: null
    };

    this.map.set(key, newEntry);
    this.addToHead(newEntry);
    this.debouncedPersist();
  }

  /**
   * Delete entry from cache - O(1)
   */
  delete(key) {
    const entry = this.map.get(key);
    
    if (!entry) {
      return false;
    }

    this.removeFromList(entry);
    this.map.delete(key);
    this.debouncedPersist();
    return true;
  }

  /**
   * Clear all entries - O(1)
   */
  clear() {
    this.map.clear();
    this.head = null;
    this.tail = null;
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
    this.expirations = 0;
    this.debouncedPersist();
  }

  /**
   * Get current cache size - O(1)
   */
  size() {
    return this.map.size;
  }

  /**
   * Get cache statistics
   */
  stats() {
    const totalRequests = this.hits + this.misses;
    const hitRate = totalRequests > 0 ? this.hits / totalRequests : 0;

    return {
      size: this.map.size,
      maxSize: this.maxSize,
      hits: this.hits,
      misses: this.misses,
      hitRate: Math.round(hitRate * 100) / 100,
      evictions: this.evictions,
      expirations: this.expirations
    };
  }

  // ============================================
  // DOUBLY LINKED LIST OPERATIONS (All O(1))
  // ============================================

  /**
   * Add entry to head (most recent) - O(1)
   */
  addToHead(entry) {
    entry.next = this.head;
    entry.prev = null;

    if (this.head !== null) {
      this.head.prev = entry;
    }

    this.head = entry;

    if (this.tail === null) {
      this.tail = entry;
    }
  }

  /**
   * Remove entry from list - O(1)
   */
  removeFromList(entry) {
    if (entry.prev !== null) {
      entry.prev.next = entry.next;
    } else {
      this.head = entry.next;
    }

    if (entry.next !== null) {
      entry.next.prev = entry.prev;
    } else {
      this.tail = entry.prev;
    }
  }

  /**
   * Move entry to head (mark as most recently used) - O(1)
   */
  moveToHead(entry) {
    if (entry === this.head) {
      return; // Already at head
    }

    this.removeFromList(entry);
    this.addToHead(entry);
  }

  /**
   * Evict LRU item (tail) - O(1)
   */
  evictLRU() {
    if (this.tail === null) {
      return;
    }

    const lruKey = this.tail.key;
    this.delete(lruKey);
    this.evictions++;
  }

  // ============================================
  // EXPIRATION & CLEANUP
  // ============================================

  /**
   * Remove all expired items - O(n)
   * Only called during eviction or background cleanup
   */
  cleanup() {
    const now = Date.now();
    const keysToDelete = [];

    for (const [key, entry] of this.map.entries()) {
      if (entry.expiresAt !== null && now > entry.expiresAt) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => {
      this.delete(key);
      this.expirations++;
    });
  }

  /**
   * Start background cleanup timer
   */
  startCleanup() {
    this.cleanupTimer = setInterval(() => {
      this.cleanup();
    }, this.cleanupInterval);
  }

  /**
   * Stop background cleanup timer and cleanup resources
   */
  destroy() {
    if (this.cleanupTimer !== null) {
      clearInterval(this.cleanupTimer);
    }
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
    }
  }

  // ============================================
  // PERSISTENCE (localStorage/fs)
  // ============================================

  /**
   * Debounced persist - prevents excessive writes
   */
  debouncedPersist() {
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(() => {
      this.persist();
    }, this.debounceDelay);
  }

  /**
   * Save cache to storage (localStorage or file system)
   */
  persist() {
    if (this.inMemoryMode) {
      return; // Skip if storage unavailable
    }

    try {
      const data = {
        entries: Array.from(this.map.entries()).map(([key, entry]) => ({
          key: entry.key,
          value: entry.value,
          expiresAt: entry.expiresAt,
          lastAccessed: entry.lastAccessed,
          createdAt: entry.createdAt
        })),
        stats: {
          hits: this.hits,
          misses: this.misses,
          evictions: this.evictions,
          expirations: this.expirations
        }
      };

      const jsonData = JSON.stringify(data);

      if (this.isBrowser) {
        // Browser: use localStorage
        localStorage.setItem(this.storageKey, jsonData);
      } else if (this.isNode) {
        // Node.js: use file system
        this.fs.writeFileSync(this.storageFile, jsonData, 'utf8');
      }
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        console.warn('[Cache] Storage quota exceeded. Entering memory-only mode.');
        this.inMemoryMode = true;
      } else {
        console.warn('[Cache] Persistence error:', error.message);
      }
    }
  }

  /**
   * Restore cache from storage (localStorage or file system)
   */
  restore() {
    try {
      let stored = null;

      if (this.isBrowser) {
        // Browser: read from localStorage
        stored = localStorage.getItem(this.storageKey);
      } else if (this.isNode) {
        // Node.js: read from file system
        if (this.fs.existsSync(this.storageFile)) {
          stored = this.fs.readFileSync(this.storageFile, 'utf8');
        }
      }
      
      if (!stored) {
        return;
      }

      const data = JSON.parse(stored);
      
      if (!data.entries || !Array.isArray(data.entries)) {
        console.warn('[Cache] Corrupted storage data. Starting fresh.');
        return;
      }

      // Restore entries in order (most recent first based on lastAccessed)
      const sortedEntries = data.entries.sort(
        (a, b) => b.lastAccessed - a.lastAccessed
      );

      for (const item of sortedEntries) {
        // Skip expired entries during restore
        if (item.expiresAt !== null && Date.now() > item.expiresAt) {
          continue;
        }

        const entry = {
          key: item.key,
          value: item.value,
          expiresAt: item.expiresAt,
          lastAccessed: item.lastAccessed,
          createdAt: item.createdAt,
          prev: null,
          next: null
        };

        this.map.set(item.key, entry);
        this.addToHead(entry);
      }

      // Restore stats
      if (data.stats) {
        this.hits = data.stats.hits || 0;
        this.misses = data.stats.misses || 0;
        this.evictions = data.stats.evictions || 0;
        this.expirations = data.stats.expirations || 0;
      }

      console.log(`[Cache] Restored ${this.map.size} entries from storage`);

    } catch (error) {
      console.warn('[Cache] Restore error:', error.message);
    }
  }
}

// ============================================
// COMPREHENSIVE TEST SUITE (17 Tests)
// ============================================

console.log('=== CACHE TEST SUITE ===\n');

let testsPassed = 0;
let testsFailed = 0;

function test(name, fn) {
  try {
    const result = fn();
    if (result) {
      console.log(`✅ PASS: ${name}`);
      testsPassed++;
    } else {
      console.log(`❌ FAIL: ${name}`);
      testsFailed++;
    }
  } catch (error) {
    console.log(`❌ FAIL: ${name} - ${error.message}`);
    testsFailed++;
  }
}

// Test 1: Basic set and get
test('Basic set and get', () => {
  const cache = new Cache(5);
  cache.set('key1', 'value1');
  return cache.get('key1') === 'value1';
});

// Test 2: Get non-existent key returns null
test('Get non-existent key returns null', () => {
  const cache = new Cache(5);
  return cache.get('nonexistent') === null;
});

// Test 3: Delete removes entry
test('Delete removes entry', () => {
  const cache = new Cache(5);
  cache.set('key1', 'value1');
  cache.delete('key1');
  return cache.get('key1') === null && cache.size() === 0;
});

// Test 4: Clear removes all entries
test('Clear removes all entries', () => {
  const cache = new Cache(5);
  cache.set('key1', 'value1');
  cache.set('key2', 'value2');
  cache.clear();
  return cache.size() === 0;
});

// Test 5: LRU eviction when cache is full
test('LRU eviction when cache is full', () => {
  const cache = new Cache(3);
  cache.set('a', 1);
  cache.set('b', 2);
  cache.set('c', 3);
  cache.get('a'); // Access 'a' to make it recently used
  cache.set('d', 4); // Should evict 'b' (least recently used)
  return cache.get('b') === null && cache.get('a') === 1 && cache.get('d') === 4;
});

// Test 6: Update existing key moves to head
test('Update existing key moves to head', () => {
  const cache = new Cache(3);
  cache.set('a', 1);
  cache.set('b', 2);
  cache.set('c', 3);
  cache.set('a', 10); // Update 'a'
  cache.set('d', 4); // Should evict 'b', not 'a'
  return cache.get('a') === 10 && cache.get('b') === null;
});

// Test 7: Null/undefined keys handled gracefully
test('Null/undefined keys handled gracefully', () => {
  const cache = new Cache(5);
  cache.set(null, 'value');
  cache.set(undefined, 'value');
  return cache.size() === 0;
});

// Test 8: Null and undefined as valid values
test('Null and undefined as valid cached values', () => {
  const cache = new Cache(5);
  cache.set('null_val', null);
  cache.set('undef_val', undefined);
  return cache.get('null_val') === null && cache.get('undef_val') === undefined;
});

// Test 9: Stats tracking - hits and misses
test('Stats tracking - hits and misses', () => {
  const cache = new Cache(5);
  cache.set('key1', 'value1');
  cache.get('key1'); // hit
  cache.get('key2'); // miss
  const stats = cache.stats();
  return stats.hits === 1 && stats.misses === 1 && stats.hitRate === 0.5;
});

// Test 10: Stats tracking - evictions
test('Stats tracking - evictions', () => {
  const cache = new Cache(2);
  cache.set('a', 1);
  cache.set('b', 2);
  cache.set('c', 3); // Evicts 'a'
  const stats = cache.stats();
  return stats.evictions === 1;
});

// Test 11: Zero or negative TTL
test('Zero or negative TTL (immediately expired)', () => {
  const cache = new Cache(5);
  cache.set('zero', 'value', 0);
  cache.set('negative', 'value', -1000);
  return cache.size() === 0;
});

// Test 12: Infinite TTL (null)
test('Infinite TTL (null)', () => {
  const cache = new Cache(5, null);
  cache.set('forever', 'value', null);
  return cache.get('forever') === 'value';
});

// Test 13: Size accuracy
test('Size accuracy', () => {
  const cache = new Cache(10);
  for (let i = 0; i < 5; i++) {
    cache.set(`key${i}`, i);
  }
  return cache.size() === 5;
});

// Test 14: Complex object storage
test('Complex object storage', () => {
  const cache = new Cache(5);
  const obj = { name: 'Alice', age: 30, hobbies: ['reading', 'coding'] };
  cache.set('user', obj);
  const retrieved = cache.get('user');
  return JSON.stringify(retrieved) === JSON.stringify(obj);
});

// Test 15: Multiple updates to same key
test('Multiple updates to same key', () => {
  const cache = new Cache(5);
  cache.set('counter', 1);
  cache.set('counter', 2);
  cache.set('counter', 3);
  return cache.get('counter') === 3 && cache.size() === 1;
});

// Test 16: Persistence - save and restore
test('Persistence - save and restore', () => {
  const cache1 = new Cache(5, null, { storageKey: 'test_cache' });
  cache1.set('persisted', 'data');
  cache1.persist(); // Force immediate save
  
  const cache2 = new Cache(5, null, { storageKey: 'test_cache' });
  return cache2.get('persisted') === 'data';
});

// Test 17: TTL expiration (async)
console.log('⏳ Running async TTL expiration test...');
const asyncCache = new Cache(5, null);
asyncCache.set('temp', 'value', 1000); // 1 second TTL

setTimeout(() => {
  const expired = asyncCache.get('temp') === null;
  if (expired) {
    console.log('✅ PASS: TTL expiration (async)');
    testsPassed++;
  } else {
    console.log('❌ FAIL: TTL expiration (async)');
    testsFailed++;
  }
  
  // Test 18: Background cleanup (async)
  console.log('⏳ Running async background cleanup test...');
  const cleanupCache = new Cache(5, null, { cleanupInterval: 2000 });
  cleanupCache.set('temp1', 'val1', 1000);
  cleanupCache.set('temp2', 'val2', 1000);
  cleanupCache.set('perm', 'val3', null);
  
  setTimeout(() => {
    const result = cleanupCache.size() === 1 && cleanupCache.get('perm') === 'val3';
    if (result) {
      console.log('✅ PASS: Background cleanup (async)');
      testsPassed++;
    } else {
      console.log('❌ FAIL: Background cleanup (async)');
      testsFailed++;
    }
    
    // Final summary
    console.log(`\n=== TEST RESULTS ===`);
    console.log(`Passed: ${testsPassed}`);
    console.log(`Failed: ${testsFailed}`);
    console.log(`Total: ${testsPassed + testsFailed}`);
    console.log(`Success Rate: ${Math.round((testsPassed / (testsPassed + testsFailed)) * 100)}%`);
    
    // Cleanup
    cleanupCache.destroy();
    asyncCache.destroy();
    
    process.exit(testsFailed > 0 ? 1 : 0);
  }, 3000);
}, 1100);

console.log('\n⏳ Waiting for async tests to complete...\n');