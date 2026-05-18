<?php
declare(strict_types=1);
?>
<style>
    :root{
        --primary:#2563eb;
        --primary-dark:#1d4ed8;
        --success:#16a34a;
        --danger:#dc2626;
        --bg:#f4f7fb;
        --card:#ffffff;
        --text:#111827;
        --muted:#6b7280;
        --border:#e5e7eb;
        --shadow:0 12px 30px rgba(0,0,0,0.08);
        --radius:18px;
    }

    *{
        margin:0;
        padding:0;
        box-sizing:border-box;
        font-family:"Segoe UI",sans-serif;
    }

    body{
        background:var(--bg);
        color:var(--text);
    }

    .page{
        max-width:1200px;
        margin:45px auto;
        padding:20px;
    }

    .page-header{
        margin-bottom:30px;
    }

    .page-header h1{
        font-size:40px;
        font-weight:700;
        margin-bottom:8px;
        color:var(--text);
    }

    .muted{
        color:var(--muted);
        font-size:15px;
    }

    .invoice-card{
        background:var(--card);
        border-radius:var(--radius);
        padding:28px;
        margin-bottom:28px;
        box-shadow:var(--shadow);
        border-left:6px solid var(--primary);
    }

    .invoice-card h2{
        font-size:22px;
        margin-bottom:14px;
        color:var(--primary-dark);
    }

    .invoice-card p{
        line-height:1.7;
        color:#374151;
        font-size:16px;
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
        background:linear-gradient(to right,var(--primary),var(--primary-dark));
        color:white;
    }

    .cart-table th{
        text-align:left;
        padding:18px;
        font-size:15px;
        font-weight:600;
    }

    .cart-table td{
        padding:18px;
        border-bottom:1px solid var(--border);
        font-size:15px;
    }

    .cart-table tbody tr{
        transition:0.25s ease;
    }

    .cart-table tbody tr:hover{
        background:#f9fafb;
    }

    .summary-card{
        background:var(--card);
        border-radius:var(--radius);
        padding:28px;
        box-shadow:var(--shadow);
        max-width:420px;
        margin-left:auto;
        margin-bottom:30px;
    }

    .summary-row{
        display:flex;
        justify-content:space-between;
        align-items:center;
    }

    .summary-row.total{
        font-size:28px;
        font-weight:700;
        color:var(--success);
    }

    .form-actions{
        display:flex;
        justify-content:flex-end;
        gap:15px;
        flex-wrap:wrap;
    }

    .btn,
    .btn-secondary{
        padding:14px 28px;
        border-radius:14px;
        text-decoration:none;
        font-size:15px;
        font-weight:600;
        transition:0.25s ease;
        cursor:pointer;
        border:none;
    }

    .btn{
        background:linear-gradient(to right,var(--primary),var(--primary-dark));
        color:white;
        box-shadow:0 10px 24px rgba(37,99,235,0.22);
    }

    .btn:hover{
        transform:translateY(-2px);
        box-shadow:0 14px 28px rgba(37,99,235,0.30);
    }

    .btn-secondary{
        background:#eef2f7;
        color:#111827;
        border:1px solid var(--border);
    }

    .btn-secondary:hover{
        background:#e5e7eb;
        transform:translateY(-2px);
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

        .form-actions{
            flex-direction:column;
        }

        .btn,
        .btn-secondary{
            width:100%;
            text-align:center;
        }
    }
</style>
<section class="page">
    <div class="page-header">
        <h1>Invoice</h1>
        <p class="muted">Review your purchase summary.</p>
    </div>

    <div class="invoice-card">
        <h2>Shipping Address</h2>
        <p><?= nl2br(htmlspecialchars($address, ENT_QUOTES, 'UTF-8')) ?></p>
    </div>

    <div class="table-wrap">
        <table class="cart-table">
            <thead>
                <tr>
                    <th>Medicine</th>
                    <th>Vendor</th>
                    <th>Unit Price</th>
                    <th>Quantity</th>
                    <th>Subtotal</th>
                </tr>
            </thead>
            <tbody>
            <?php foreach ($items as $item): ?>
                <?php
                    $price = (float)$item['price'];
                    $quantity = (int)$item['quantity'];
                    $subtotal = $price * $quantity;
                ?>
                <tr>
                    <td><?= htmlspecialchars($item['name'], ENT_QUOTES, 'UTF-8') ?></td>
                    <td><?= htmlspecialchars($item['vendor_name'], ENT_QUOTES, 'UTF-8') ?></td>
                    <td>BDT <?= number_format($price, 2) ?></td>
                    <td><?= $quantity ?></td>
                    <td>BDT <?= number_format($subtotal, 2) ?></td>
                </tr>
            <?php endforeach; ?>
            </tbody>
        </table>
    </div>

    <div class="summary-card">
        <div class="summary-row total">
            <span>Total</span>
            <span>BDT <?= number_format((float)$totals['total_amount'], 2) ?></span>
        </div>
    </div>

    <form method="post" action="<?= $baseUrl ?>/checkout/confirm" class="form-actions">
        <input type="hidden" name="_csrf" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>">
        <button class="btn" type="submit">Confirm Purchase</button>
        <a class="btn-secondary" href="<?= $baseUrl ?>/cart">Cancel</a>
    </form>
</section>
