<script setup>
import { ref } from "vue";
const imageIndex = ref(0);
import { Heart, Plus, Minus } from "lucide-vue-next";
import { useShop } from "./shop";
defineProps({ p: Object, detail: Boolean });
const s = useShop(),
  t = s.t;
</script>
<template>
  <article :class="{ detail }">
    <RouterLink :to="'/product/' + p.id" :aria-label="s.name(p)" class="photo"
      ><img
        v-if="p.images?.length"
        :src="p.images[imageIndex] || p.images[0]"
        class="max-h-48 object-contain"
        :alt="$l('Product')" /><span
        v-else-if="p.id > 16"
        class="p-12 text-teal-700"
        >{{ $l(p.type) }}</span
      >
      <div
        v-else
        :style="{
          backgroundPosition:
            (((p.id - 1) % 4) * 100) / 3 +
            '% ' +
            (Math.floor((p.id - 1) / 4) * 100) / 3 +
            '%',
        }"
      ></div
    ></RouterLink>
    <button
      class="heart"
      :aria-label="t('Wishlist', 'পছন্দ')"
      :aria-pressed="s.wishes.includes(p.id)"
      @click="s.wish(p.id)"
    >
      <Heart :fill="s.wishes.includes(p.id) ? 'currentColor' : 'none'" />
    </button>
    <div class="info">
      <button
        v-if="detail && p.images?.length > 1"
        @click="imageIndex = (imageIndex + 1) % p.images.length"
      >
        {{ $l("Next image →") }}</button><small>{{ $l(p.brand) }}</small>
      <RouterLink :to="'/product/' + p.id"
        ><h3>{{ s.name(p) }}</h3></RouterLink
      >
      <p v-if="detail">
        {{
          $l(
            [p.generic, p.variant, p.strength, p.description, p.storage]
              .filter(Boolean)
              .join(" · "),
          )
        }}<br />{{ $l(p.type) }} · {{ $l(p.stock) }}
        {{ t("units available in this demo", "টি নমুনা মজুত") }}<br />{{
          t(
            "Illustrative packaging. Check the actual product label before use.",
            "ছবিটি নমুনা। ব্যবহারের আগে আসল পণ্যের লেবেল দেখুন।",
          )
        }}
      </p>
      <small v-if="p.mrp > p.price"
        ><del>৳{{ $l(p.mrp) }}</del> · {{ t("Save", "সাশ্রয়") }}
        {{ $l(Math.round(((p.mrp - p.price) * 100) / p.mrp)) }}%</small
      ><small v-if="p.rx"
        >{{ $l("Rx ·") }}
        {{ t("Demo approval required", "অনুমোদন প্রয়োজন") }}</small
      ><small v-if="!p.stock">{{ t("Sold out", "মজুত নেই") }}</small
      ><small v-else class="green">● {{ t("In stock", "মজুত আছে") }}</small>
      <div class="row mt-3">
        <b
          >৳{{ $l(p.price) }}
          <small
            >/ {{ $l(p.unit === "unit" ? t("unit", "একক") : p.unit) }}</small
          ></b
        >
        <div v-if="s.cart[p.id]" class="qty">
          <button :aria-label="$l('Decrease')" @click="s.change(p, -1)">
            <Minus /></button
          >{{ $l(s.cart[p.id])
          }}<button
            :aria-label="$l('Increase')"
            :disabled="s.cart[p.id] >= p.stock"
            @click="s.change(p, 1)"
          >
            <Plus />
          </button>
        </div>
        <button v-else :disabled="!p.stock" class="add" @click="s.change(p, 1)">
          <Plus />{{ t("Add", "যোগ") }}
        </button>
      </div>
    </div>
  </article>
</template>
