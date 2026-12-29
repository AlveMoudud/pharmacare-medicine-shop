<script setup>
import { ref, computed } from "vue";
import { db, products, check, audit } from "./ledger";
import { groups } from "./catalog";
defineProps({ run: Function });
const kind = ref("Categories"),
  text = ref(""),
  bn = ref(""),
  index = ref(-1);
const data = computed(
  () =>
    ({
      Categories: groups,
      Manufacturers: db.brands,
      Units: db.units,
      Locations: db.locations,
    })[kind.value],
);
function reset() {
  index.value = -1;
  text.value = bn.value = "";
}
function name(row) {
  return Array.isArray(row) ? row[0] : row;
}
function save() {
  check(
    text.value &&
      !data.value.some(
        (v, i) =>
          i !== index.value &&
          name(v).toLowerCase() === text.value.toLowerCase(),
      ),
    "Enter a unique name",
  );
  const value =
    kind.value === "Categories"
      ? [text.value, bn.value || text.value]
      : text.value;
  if (index.value < 0) data.value.push(value);
  else {
    const old = data.value[index.value];
    const field =
      kind.value === "Manufacturers"
        ? "brand"
        : kind.value === "Units"
          ? "unit"
          : null;
    if (field) for (const p of products) if (p[field] === old) p[field] = value;
    data.value[index.value] = value;
  }
  audit(kind.value, text.value);
  reset();
}
</script>
<template>
  <div class="toolbar">
    <button
      v-for="x in ['Categories', 'Manufacturers', 'Units', 'Locations']"
      :class="kind === x ? 'primary' : 'outline'"
      @click="
        kind = x;
        reset();
      "
    >
      {{ $l(x) }}
    </button>
  </div>
  <form class="tile fields" @submit.prevent="run(save)">
    <h3>{{ $l(index < 0 ? "Add" : "Rename") }} · {{ $l(kind) }}</h3>
    <label
      >{{ $l("Name")
      }}<input v-model.trim="text" required maxlength="50" /></label
    ><label v-if="kind === 'Categories'"
      >{{ $l("Bangla") }}<input v-model.trim="bn" /></label
    ><button class="primary">{{ $l("Save") }}</button
    ><button type="button" @click="reset">{{ $l("Clear") }}</button>
  </form>
  <div class="tile">
    <p v-if="kind === 'Locations'">
      {{
        $l(
          "Only Main supplies the storefront and register. Use the batch register to transfer quantities.",
        )
      }}
    </p>
    <div class="row line" v-for="(v, i) in data">
      <div>
        {{ $l(name(v)) }} <small v-if="Array.isArray(v)">{{ $l(v[1]) }}</small>
      </div>
      <button
        v-if="kind !== 'Locations'"
        @click="
          index = i;
          text = name(v);
          bn = Array.isArray(v) ? v[1] : '';
        "
      >
        {{ $l("Rename") }}
      </button>
    </div>
  </div>
</template>
