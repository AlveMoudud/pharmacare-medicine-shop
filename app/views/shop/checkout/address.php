<?php
declare(strict_types=1);
?>
<style>
    :root{
        --primary:#2563eb;
        --primary-dark:#1d4ed8;
        --secondary:#f3f4f6;
        --bg:#f5f7fb;
        --text:#111827;
        --muted:#6b7280;
        --border:#dbe3ef;
        --danger:#dc2626;
        --card:#ffffff;
        --shadow:0 12px 30px rgba(0,0,0,0.08);
        --radius:18px;
    }

    *{
        margin:0;
        padding:0;
        box-sizing:border-box;
        font-family:"Segoe UI", sans-serif;
    }

    body{
        background:var(--bg);
        color:var(--text);
    }

    .page{
        max-width:700px;
        margin:50px auto;
        padding:20px;
    }

    .page-header{
        margin-bottom:28px;
    }

    .page-header h1{
        font-size:36px;
        font-weight:700;
        margin-bottom:8px;
        color:var(--text);
    }

    .muted{
        color:var(--muted);
        font-size:15px;
    }

    .form-card{
        background:var(--card);
        padding:35px;
        border-radius:var(--radius);
        box-shadow:var(--shadow);
        border:1px solid #eef2f7;
    }

    .form-card label{
        display:block;
        margin-bottom:10px;
        font-size:15px;
        font-weight:600;
        color:var(--text);
    }

    .form-card textarea{
        width:100%;
        padding:16px;
        border:1px solid var(--border);
        border-radius:14px;
        font-size:16px;
        resize:none;
        outline:none;
        transition:0.25s ease;
        background:#fafcff;
    }

    .form-card textarea:focus{
        border-color:var(--primary);
        background:#fff;
        box-shadow:0 0 0 4px rgba(37,99,235,0.12);
    }

    .form-error{
        margin-top:10px;
        color:var(--danger);
        font-size:14px;
        font-weight:500;
    }

    .form-actions{
        display:flex;
        gap:14px;
        margin-top:28px;
        flex-wrap:wrap;
    }

    .btn,
    .btn-secondary{
        flex:1;
        display:flex;
        justify-content:center;
        align-items:center;
        padding:14px 20px;
        border-radius:14px;
        font-size:15px;
        font-weight:600;
        text-decoration:none;
        transition:0.25s ease;
        cursor:pointer;
    }

    .btn{
        background:linear-gradient(to right, var(--primary), var(--primary-dark));
        color:white;
        border:none;
        box-shadow:0 10px 22px rgba(37,99,235,0.20);
    }

    .btn:hover{
        transform:translateY(-2px);
        box-shadow:0 14px 26px rgba(37,99,235,0.28);
    }

    .btn-secondary{
        background:var(--secondary);
        color:var(--text);
        border:1px solid var(--border);
    }

    .btn-secondary:hover{
        background:#e5e7eb;
        transform:translateY(-2px);
    }

    @media(max-width:600px){
        .form-card{
            padding:24px;
        }

        .page-header h1{
            font-size:28px;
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
        <h1>Checkout - Address</h1>
        <p class="muted">Confirm your delivery address.</p>
    </div>

    <form id="checkout-address-form" class="form-card" method="post" action="<?= $baseUrl ?>/checkout/address">
        <input type="hidden" name="_csrf" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>">
        <label for="shipping_address">Shipping address</label>
        <textarea id="shipping_address" name="shipping_address" rows="4" required><?= htmlspecialchars((string)$address, ENT_QUOTES, 'UTF-8') ?></textarea>
        <?php if (!empty($errors['shipping_address'])): ?>
            <p class="form-error"><?= htmlspecialchars($errors['shipping_address'], ENT_QUOTES, 'UTF-8') ?></p>
        <?php endif; ?>
        <div class="form-actions">
            <button class="btn" type="submit">Continue to Invoice</button>
            <a class="btn-secondary" href="<?= $baseUrl ?>/cart">Back to Cart</a>
        </div>
    </form>
</section>
