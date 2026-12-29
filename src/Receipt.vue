<script setup>
import { money, printPage } from "./ledger";
defineProps({ order: Object });
</script>
<template>
  <section class="receipt">
    <div class="row">
      <b>PharmaCare</b
      ><button class="outline" @click="printPage">Print / PDF</button>
    </div>
    <p>Demo invoice #{{ order.id }} · {{ order.day }} · {{ order.customer }}</p>
    <div class="row line" v-for="i in order.items" :key="i.id">
      {{ i.name }} × {{ i.n
      }}<strong style="width: auto">{{ money(i.price * i.n) }}</strong>
    </div>
    <p>
      Discount {{ money(order.discount) }} · Delivery {{ money(order.fee) }}
    </p>
    <h3>{{ money(order.total) }} · {{ order.method }}</h3>
    <p>
      {{
        order.refunded
          ? "Refunded"
          : order.cancelled
            ? "Cancelled"
            : order.paid
              ? "Paid"
              : "Pending"
      }}
      · Change {{ money(order.change) }}
    </p>
  </section>
</template>
<style>
.receipt {
  padding: 20px;
  background: white;
  border-radius: 16px;
  margin: 16px auto;
  max-width: 640px;
}
@media print {
  body:has(.receipt) * {
    visibility: hidden;
  }
  body:has(.receipt) .receipt,
  body:has(.receipt) .receipt * {
    visibility: visible;
  }
  .receipt {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
  }
  .receipt button {
    display: none;
  }
}
</style>
