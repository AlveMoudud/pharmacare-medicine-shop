<?php
declare(strict_types=1);

$statusLabel = $order['status'] === 'pending' ? 'Pending admin approval' : (string)$order['status'];
?>
<style>
    :root{
        --primary:#2563eb;
        --primary-dark:#1d4ed8;
        --success:#16a34a;
        --warning:#f59e0b;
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
        text-align:center;
    }

    .page-header h1{
        font-size:42px;
        font-weight:700;
        margin-bottom:10px;
        color:var(--success);
    }

    .muted{
        color:var(--muted);
        font-size:16px;
    }

    .summary-card{
        background:var(--card);
        border-radius:var(--radius);
        padding:35px;
        box-shadow:var(--shadow);
        margin-bottom:30px;
        border-top:6px solid var(--success);
    }

    .summary-row{
        display:flex;
        justify-content:space-between;
        align-items:center;
        padding:16px 0;
        border-bottom:1px solid var(--border);
        font-size:17px;
    }

    .summary-row:last-child{
        border-bottom:none;
    }

    .summary-row.total{
        font-size:28px;
        font-weight:700;
        color:var(--success);
    }

    .badge{
        background:#fef3c7;
        color:#92400e;
        padding:8px 16px;
        border-radius:999px;
        font-size:14px;
        font-weight:600;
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

    .form-actions{
        display:flex;
        justify-content:center;
        margin-top:10px;
    }

    .btn{
        display:inline-flex;
        align-items:center;
        justify-content:center;
        padding:15px 34px;
        border-radius:14px;
        background:linear-gradient(to right,var(--primary),var(--primary-dark));
        color:white;
        text-decoration:none;
        font-size:16px;
        font-weight:600;
        transition:0.25s ease;
        box-shadow:0 10px 24px rgba(37,99,235,0.22);
    }

    .btn:hover{
        transform:translateY(-3px);
        box-shadow:0 14px 30px rgba(37,99,235,0.32);
    }

    @media(max-width:900px){

        .page-header h1{
            font-size:34px;
        }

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

        .summary-row{
            font-size:15px;
        }

        .summary-row.total{
            font-size:24px;
        }

        .btn{
            width:100%;
        }
    }
</style>
<section class="page">
    <div class="page-header">
        <h1>Order Confirmed</h1>
        <p class="muted">Your order is pending admin approval.</p>
    </div>

    <div class="summary-card">
        <div class="summary-row">
            <span>Order ID</span>
            <span>#<?= (int)$order['id'] ?></span>
        </div>
        <div class="summary-row">
            <span>Status</span>
            <span class="badge"><?= htmlspecialchars($statusLabel, ENT_QUOTES, 'UTF-8') ?></span>
        </div>
        <div class="summary-row total">
            <span>Total</span>
            <span>BDT <?= number_format((float)$order['total_amount'], 2) ?></span>
        </div>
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
                    $price = (float)$item['unit_price'];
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

    <div class="form-actions">
        <a class="btn" href="<?= $baseUrl ?>/cart">Back to Cart</a>
    </div>
</section>
