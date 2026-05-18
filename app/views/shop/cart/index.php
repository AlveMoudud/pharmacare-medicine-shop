<?php
declare(strict_types=1);
?>
<style>
    :root{
        --primary:#2563eb;
        --primary-dark:#1d4ed8;
        --danger:#dc2626;
        --bg:#f4f7fb;
        --card:#ffffff;
        --text:#111827;
        --muted:#6b7280;
        --border:#e5e7eb;
        --shadow:0 10px 30px rgba(0,0,0,0.08);
        --radius:18px;
    }

    *{
        margin:0;
        padding:0;
        box-sizing:border-box;
        font-family: "Segoe UI", sans-serif;
    }

    body{
        background:var(--bg);
        color:var(--text);
    }

    .page{
        max-width:1200px;
        margin:40px auto;
        padding:20px;
    }

    .page-header{
        margin-bottom:25px;
    }

    .page-header h1{
        font-size:38px;
        font-weight:700;
        margin-bottom:8px;
        color:#111827;
    }

    .muted{
        color:var(--muted);
        font-size:15px;
    }

    .alert.error{
        background:#fee2e2;
        color:#991b1b;
        border:1px solid #fecaca;
        padding:14px 18px;
        border-radius:12px;
        margin-bottom:20px;
    }

    .table-wrap{
        background:var(--card);
        border-radius:var(--radius);
        overflow:hidden;
        box-shadow:var(--shadow);
        margin-bottom:30px;
    }

    .cart-table{
        width:100%;
        border-collapse:collapse;
    }

    .cart-table thead{
        background:linear-gradient(to right, var(--primary), var(--primary-dark));
        color:white;
    }

    .cart-table th{
        padding:18px;
        text-align:left;
        font-size:15px;
        font-weight:600;
    }

    .cart-table td{
        padding:20px 18px;
        border-bottom:1px solid var(--border);
        vertical-align:middle;
    }

    .cart-table tbody tr{
        transition:0.25s ease;
    }

    .cart-table tbody tr:hover{
        background:#f9fafb;
    }

    .qty-controls{
        display:flex;
        align-items:center;
        gap:10px;
        margin-bottom:6px;
    }

    .qty-input{
        width:70px;
        height:42px;
        border:1px solid var(--border);
        border-radius:10px;
        text-align:center;
        font-size:16px;
        outline:none;
        transition:0.2s;
    }

    .qty-input:focus{
        border-color:var(--primary);
        box-shadow:0 0 0 3px rgba(37,99,235,0.15);
    }

    .btn-ghost{
        width:40px;
        height:40px;
        border:none;
        border-radius:10px;
        background:#eef2ff;
        color:var(--primary);
        font-size:20px;
        cursor:pointer;
        transition:0.2s ease;
        font-weight:700;
    }

    .btn-ghost:hover{
        background:var(--primary);
        color:white;
        transform:scale(1.05);
    }

    .link-danger{
        border:none;
        background:none;
        color:var(--danger);
        font-weight:600;
        cursor:pointer;
        transition:0.2s;
        font-size:15px;
    }

    .link-danger:hover{
        color:#991b1b;
        text-decoration:underline;
    }

    .summary-card{
        background:var(--card);
        padding:28px;
        border-radius:var(--radius);
        box-shadow:var(--shadow);
        max-width:400px;
        margin-left:auto;
    }

    .summary-row{
        display:flex;
        justify-content:space-between;
        align-items:center;
        margin-bottom:18px;
        font-size:17px;
    }

    .summary-row.total{
        border-top:1px solid var(--border);
        padding-top:18px;
        font-size:24px;
        font-weight:700;
        color:var(--primary-dark);
    }

    .summary-actions{
        margin-top:25px;
    }

    .btn{
        display:inline-flex;
        justify-content:center;
        align-items:center;
        width:100%;
        padding:14px 20px;
        background:linear-gradient(to right, var(--primary), var(--primary-dark));
        color:white;
        text-decoration:none;
        border:none;
        border-radius:14px;
        font-size:16px;
        font-weight:600;
        transition:0.25s ease;
        cursor:pointer;
    }

    .btn:hover{
        transform:translateY(-2px);
        box-shadow:0 12px 25px rgba(37,99,235,0.25);
    }

    .empty-state{
        background:var(--card);
        border-radius:var(--radius);
        padding:60px 20px;
        text-align:center;
        box-shadow:var(--shadow);
    }

    .empty-state p{
        font-size:20px;
        margin-bottom:20px;
        color:var(--muted);
    }

    @media(max-width:900px){
        .cart-table thead{
            display:none;
        }

        .cart-table,
        .cart-table tbody,
        .cart-table tr,
        .cart-table td{
            display:block;
            width:100%;
        }

        .cart-table tr{
            padding:18px;
            border-bottom:1px solid var(--border);
        }

        .cart-table td{
            border:none;
            padding:10px 0;
        }

        .summary-card{
            max-width:100%;
        }
    }
</style>
<section class="page">
    <div class="page-header">
        <h1>My Cart</h1>
        <p class="muted">Review your items and adjust quantities.</p>
    </div>

    <div class="alert error js-cart-error" hidden></div>

    <?php if (empty($items)): ?>
        <div class="empty-state">
            <p>Your cart is empty.</p>
            <a class="btn" href="<?= $baseUrl ?>/">Browse medicines</a>
        </div>
    <?php else: ?>
        <div class="table-wrap">
            <table class="cart-table">
                <thead>
                    <tr>
                        <th>Medicine</th>
                        <th>Vendor</th>
                        <th>Unit Price</th>
                        <th>Quantity</th>
                        <th>Subtotal</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                <?php foreach ($items as $item): ?>
                    <?php
                        $price = (float)$item['price'];
                        $quantity = (int)$item['quantity'];
                        $subtotal = $price * $quantity;
                    ?>
                    <tr class="js-cart-row"
                        data-medicine-id="<?= (int)$item['medicine_id'] ?>"
                        data-max="<?= (int)$item['availability'] ?>">
                        <td><?= htmlspecialchars($item['name'], ENT_QUOTES, 'UTF-8') ?></td>
                        <td><?= htmlspecialchars($item['vendor_name'], ENT_QUOTES, 'UTF-8') ?></td>
                        <td>BDT <?= number_format($price, 2) ?></td>
                        <td>
                            <div class="qty-controls">
                                <button class="btn-ghost js-qty-minus" type="button" aria-label="Decrease quantity">-</button>
                                <input class="qty-input js-qty-input" type="number" min="1"
                                       max="<?= (int)$item['availability'] ?>" value="<?= $quantity ?>">
                                <button class="btn-ghost js-qty-plus" type="button" aria-label="Increase quantity">+</button>
                            </div>
                            <small class="muted">Stock: <?= (int)$item['availability'] ?></small>
                        </td>
                        <td>BDT <span class="js-subtotal"><?= number_format($subtotal, 2) ?></span></td>
                        <td>
                            <button class="link-danger js-remove-item" type="button">Remove</button>
                        </td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </div>

        <div class="summary-card">
            <div class="summary-row">
                <span>Total items</span>
                <span class="js-cart-count-inline"><?= (int)$totals['item_count'] ?></span>
            </div>
            <div class="summary-row total">
                <span>Total</span>
                <span>BDT <span class="js-cart-total"><?= number_format((float)$totals['total_amount'], 2) ?></span></span>
            </div>
            <div class="summary-actions">
                <a class="btn" href="<?= $baseUrl ?>/checkout">Proceed to Checkout</a>
            </div>
        </div>
    <?php endif; ?>
</section>
