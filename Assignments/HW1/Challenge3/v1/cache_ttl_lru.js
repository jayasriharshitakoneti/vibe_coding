class CacheWithTTL {
  constructor(maxSize = 100, defaultTTL = 60000) {
    this.maxSize = maxSize;
    this.defaultTTL = defaultTTL;
    this.cache = new Map();
    this.accessOrder = new Map(); // Track access time for LRU
  }

  set(key, value, ttl = null) {
    const expiresAt = Date.now() + (ttl || this.defaultTTL);
    
    // If cache is full and key doesn't exist, evict LRU item
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      this.evictLRU();
    }
    
    this.cache.set(key, { value, expiresAt });
    this.accessOrder.set(key, Date.now());
    this.persist();
    
    return true;
  }

  get(key) {
    if (!this.cache.has(key)) {
      return null;
    }
    
    const item = this.cache.get(key);
    
    // Check if expired
    if (Date.now() > item.expiresAt) {
      this.delete(key);
      return null;
    }
    
    // Update access time for LRU
    this.accessOrder.set(key, Date.now());
    return item.value;
  }

  delete(key) {
    this.cache.delete(key);
    this.accessOrder.delete(key);
    this.persist();
    return true;
  }

  clear() {
    this.cache.clear();
    this.accessOrder.clear();
    this.persist();
  }

  evictLRU() {
    // Remove expired items first
    this.removeExpired();
    
    // If still at capacity, remove least recently used
    if (this.cache.size >= this.maxSize) {
      let oldestKey = null;
      let oldestTime = Infinity;
      
      for (const [key, time] of this.accessOrder.entries()) {
        if (time < oldestTime) {
          oldestTime = time;
          oldestKey = key;
        }
      }
      
      if (oldestKey) {
        this.delete(oldestKey);
      }
    }
  }

  removeExpired() {
    const now = Date.now();
    const keysToDelete = [];
    
    for (const [key, item] of this.cache.entries()) {
      if (now > item.expiresAt) {
        keysToDelete.push(key);
      }
    }
    
    keysToDelete.forEach(key => this.delete(key));
    return keysToDelete.length;
  }

  persist() {
    // Store in memory (localStorage not available in Claude artifacts)
    // In a real environment, you would use:
    // localStorage.setItem('cache', JSON.stringify(this.serialize()));
    this.snapshot = this.serialize();
  }

  serialize() {
    return {
      cache: Array.from(this.cache.entries()),
      accessOrder: Array.from(this.accessOrder.entries()),
      maxSize: this.maxSize,
      defaultTTL: this.defaultTTL
    };
  }

  static deserialize(data) {
    const cache = new CacheWithTTL(data.maxSize, data.defaultTTL);
    cache.cache = new Map(data.cache);
    cache.accessOrder = new Map(data.accessOrder);
    cache.removeExpired(); // Clean up any expired items on load
    return cache;
  }

  size() {
    this.removeExpired();
    return this.cache.size;
  }

  has(key) {
    return this.get(key) !== null;
  }

  keys() {
    this.removeExpired();
    return Array.from(this.cache.keys());
  }

  stats() {
    this.removeExpired();
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      keys: this.keys(),
      utilization: `${((this.cache.size / this.maxSize) * 100).toFixed(1)}%`
    };
  }
}

// Example usage
const cache = new CacheWithTTL(5, 5000); // Max 5 items, 5 second TTL

// Set some values
cache.set('user:1', { name: 'Alice', age: 30 });
cache.set('user:2', { name: 'Bob', age: 25 });
cache.set('user:3', { name: 'Charlie', age: 35 }, 10000); // Custom 10s TTL

console.log('Initial cache:', cache.stats());
console.log('Get user:1:', cache.get('user:1'));

// Add more items to trigger LRU eviction
cache.set('user:4', { name: 'Diana', age: 28 });
cache.set('user:5', { name: 'Eve', age: 32 });
cache.set('user:6', { name: 'Frank', age: 29 }); // Should evict user:2 (LRU)

console.log('\nAfter adding user:6:', cache.stats());
console.log('User:2 still exists?', cache.has('user:2'));

// Test TTL expiration
setTimeout(() => {
  console.log('\nAfter 6 seconds (TTL expired):');
  console.log('User:1 still exists?', cache.has('user:1'));
  console.log('User:3 still exists?', cache.has('user:3')); // Should still exist (10s TTL)
  console.log('Cache stats:', cache.stats());
}, 6000);

// Demonstrate serialization
console.log('\nSerialized cache:', JSON.stringify(cache.serialize(), null, 2));

// Test deserialization
const restored = CacheWithTTL.deserialize(cache.serialize());
console.log('Restored cache stats:', restored.stats());