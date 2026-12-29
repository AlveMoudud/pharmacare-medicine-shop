<script setup>
import { computed, reactive, ref } from 'vue'
import products from './products.json'

const query = ref('')
const category = ref('All forms')
const categories = ['All forms', ...new Set(products.map(p => p.type))]
const results = computed(() => products.filter(p =>
  (category.value === categories[0] || category.value === p.type) &&
  [p.name, p.brand, p.type].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())
))

const dialog = ref(null)
const cart = reactive({})
const lines = computed(() => products.filter(p => cart[p.id]))
const count = computed(() => lines.value.reduce((sum, p) => sum + cart[p.id], 0))
const total = computed(() => lines.value.reduce((sum, p) => sum + cart[p.id] * p.price, 0))

function change(p, amount) {
  cart[p.id] = Math.max(0, Math.min(p.stock, (cart[p.id] || 0) + amount))
}
</script>

<template>
  <header>
    <strong><i aria-hidden="true">✚</i> PharmaCare</strong>
    <button @click="dialog.showModal()">Cart · {{ count }}</button>
  </header>
  <main>
    <section>
      <div>
        <small>MEDICINE SHOP</small>
        <h1>Find your medicine</h1>
      </div>
      <input v-model="query" type="search" aria-label="Search medicines" placeholder="Search by medicine or manufacturer">
    </section>
    <nav aria-label="Medicine forms">
      <button v-for="type in categories" :key="type" :aria-pressed="category === type"
        @click="category = type">{{ type }}</button>
    </nav>
    <p v-if="!results.length">No matches. Try a different name or form.</p>
    <div class="grid">
      <article v-for="p in results" :key="p.id">
        <div class="art" aria-hidden="true">
          <div class="box">✚ {{ p.name.split(' ')[0] }}<span>{{ p.type }}</span></div>
        </div>
        <small>{{ p.type }}</small>
        <h2>{{ p.name }}</h2>
        <p>{{ p.brand }}</p>
        <footer>
          <b>৳{{ p.price }}</b>
          <button :disabled="cart[p.id] === p.stock" @click="change(p, 1)">
            {{ cart[p.id] ? 'Added (' + cart[p.id] + ')' : '+ Add' }}
          </button>
        </footer>
      </article>
    </div>
  </main>
  <dialog ref="dialog" aria-label="Shopping cart">
    <footer><h2>Your cart</h2><button @click="dialog.close()">Close</button></footer>
    <p v-if="!count">Your cart is empty.</p>
    <footer v-for="p in lines" :key="p.id">
      <div>{{ p.name }}<br>৳{{ p.price * cart[p.id] }}</div>
      <div class="controls">
        <button :aria-label="'Remove one ' + p.name" @click="change(p, -1)">−</button>
        {{ cart[p.id] }}
        <button :aria-label="'Add one ' + p.name" :disabled="cart[p.id] === p.stock" @click="change(p, 1)">+</button>
      </div>
    </footer>
    <h3>Total ৳{{ total }}</h3>
    <p>Demo only. Orders cannot be placed.</p>
  </dialog>
</template>
