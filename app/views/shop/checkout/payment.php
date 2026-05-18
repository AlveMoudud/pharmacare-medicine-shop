<?php
declare(strict_types=1);
?>
<style>
    :root{
        --primary:#2563eb;
        --primary-dark:#1d4ed8;
        --success:#16a34a;
        --bg:#f4f7fb;
        --card:#ffffff;
        --text:#111827;
        --muted:#6b7280;
        --border:#e5e7eb;
        --danger:#dc2626;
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
        max-width:900px;
        margin:45px auto;
        padding:20px;
    }

    .page-header{
        margin-bottom:28px;
    }

    .page-header h1{
        font-size:38px;
        font-weight:700;
        margin-bottom:8px;
    }

    .muted{
        color:var(--muted);
        font-size:15px;
    }

    .summary-card{
        background:var(--card);
        padding:28px;
        border-radius:var(--radius);
        box-shadow:var(--shadow);
        margin-bottom:28px;
        border-left:6px solid var(--success);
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

    .form-card{
        background:var(--card);
        padding:35px;
        border-radius:var(--radius);
        box-shadow:var(--shadow);
    }

    .radio-group{
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(220px,1fr));
        gap:18px;
        margin-bottom:24px;
    }

    .radio-group label{
        position:relative;
        display:flex;
        align-items:center;
        gap:15px;
        padding:18px;
        border:2px solid var(--border);
        border-radius:16px;
        cursor:pointer;
        transition:0.25s ease;
        background:#fafcff;
        font-weight:600;
    }

    .radio-group label:hover{
        border-color:var(--primary);
        transform:translateY(-3px);
        box-shadow:0 10px 24px rgba(37,99,235,0.10);
    }

    .radio-group input[type="radio"]{
        accent-color:var(--primary);
        width:18px;
        height:18px;
    }

    .payment-icon{
        width:42px;
        height:42px;
        object-fit:contain;
        border-radius:10px;
        background:white;
        padding:4px;
    }

    .form-error{
        color:var(--danger);
        font-size:14px;
        margin-bottom:18px;
        font-weight:500;
    }

    .form-actions{
        display:flex;
        gap:15px;
        margin-top:25px;
        flex-wrap:wrap;
    }

    .btn,
    .btn-secondary{
        flex:1;
        padding:14px 22px;
        border-radius:14px;
        text-decoration:none;
        text-align:center;
        font-size:15px;
        font-weight:600;
        transition:0.25s ease;
        cursor:pointer;
    }

    .btn{
        border:none;
        background:linear-gradient(to right,var(--primary),var(--primary-dark));
        color:white;
        box-shadow:0 10px 24px rgba(37,99,235,0.20);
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

    @media(max-width:600px){

        .page-header h1{
            font-size:30px;
        }

        .form-card{
            padding:24px;
        }

        .form-actions{
            flex-direction:column;
        }

        .btn,
        .btn-secondary{
            width:100%;
        }
    }
</style>
<section class="page">
    <div class="page-header">
        <h1>Payment Method</h1>
        <p class="muted">Select how you want to pay.</p>
    </div>

    <div class="summary-card">
        <div class="summary-row total">
            <span>Total</span>
            <span>BDT <?= number_format((float)$totals['total_amount'], 2) ?></span>
        </div>
    </div>

    <form id="payment-form" class="form-card" method="post" action="<?= $baseUrl ?>/checkout/payment">
        <input type="hidden" name="_csrf" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>">
        <div class="radio-group">
            <label><input type="radio" name="payment_method" value="Credit Card">Credit Card</label>
            <label><input type="radio" name="payment_method" value="bKash">bKash</label>
            <label><input type="radio" name="payment_method" value="Nagad">Nagad</label>
            <label><input type="radio" name="payment_method" value="Bank Transfer">Bank Transfer</label>
            <label><input type="radio" name="payment_method" value="Cash on Delivery">Cash on Delivery</label>
        </div>
        <?php if (!empty($errors['payment'])): ?>
            <p class="form-error"><?= htmlspecialchars($errors['payment'], ENT_QUOTES, 'UTF-8') ?></p>
        <?php endif; ?>
        <div class="form-actions">
            <button class="btn" type="submit">Place Order</button>
            <a class="btn-secondary" href="<?= $baseUrl ?>/checkout/invoice">Back to Invoice</a>
        </div>
    </form>
</section>
