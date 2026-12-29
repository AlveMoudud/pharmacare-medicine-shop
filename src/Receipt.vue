<script setup>
import { money, printPage } from "./ledger";
defineProps({ order: Object });
</script>
<template>
  <section class="receipt">
    <div class="row">
      <b>{{ $l("PharmaCare") }}</b><button class="outline" @click="printPage">
        {{ $l("Print / PDF") }}
      </button>
    </div>
    <p>
      {{ $l("Demo invoice #") }}{{ $l(order.id) }} · {{ $l(order.day) }} ·
      {{ $l(order.customer) }}
    </p>
    <div class="row line" v-for="i in order.items" :key="i.id">
      {{ $l(i.name) }} × {{ $l(i.n)
      }}<strong style="width: auto">{{ money(i.price * i.n) }}</strong>
    </div>
    <p>
      {{ $l("Discount") }} {{ money(order.discount) }} {{ $l("· Delivery") }}
      {{ money(order.fee) }}
    </p>
    <p>
      {{ $l("Tax") }} {{ money(order.tax || 0) }} ·
      {{ $l("Transaction") }} PC-{{ order.id }}
    </p>
    <p>
      {{ $l("Batch") }} ·
      {{ order.alloc.map((a) => a.batch + " × " + $l(a.n)).join(", ") }}
    </p>
    <h3>{{ money(order.total) }} · {{ $l(order.method) }}</h3>
    <p>
      {{
        $l(
          order.refunded
            ? "Refunded"
            : order.cancelled
              ? "Cancelled"
              : order.paid
                ? "Paid"
                : "Pending",
        )
      }}
      {{ $l("· Change") }} {{ money(order.change) }}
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
