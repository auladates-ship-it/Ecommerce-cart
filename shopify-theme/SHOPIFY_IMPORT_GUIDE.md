# Shopify Product Import Guide — Aula Dates & Dry Fruits

This guide explains how to import the complete product catalog into your Shopify store in just a few clicks.

---

## 1. Files Provided

| File Name | Purpose | Link |
| :--- | :--- | :--- |
| **`shopify_products_import.csv`** | Official Shopify Product CSV Import Format (51 items, 188 variant rows) | [`shopify_products_import.csv`](./shopify_products_import.csv) |
| **`aula_dates_product_catalog.csv`** | Master Spreadsheet / ERP Catalog (single row per product with metadata) | [`aula_dates_product_catalog.csv`](./aula_dates_product_catalog.csv) |
| **`shopify_product_images.zip`** | Full Pack of all 51 high-resolution product photographs (41.8 MB) | [`shopify_product_images.zip`](./shopify_product_images.zip) |

---

## 2. Step-by-Step Shopify Import Instructions

1. Log into your **Shopify Admin** (`https://admin.shopify.com/store/YOUR-STORE-NAME`).
2. In the left navigation, click **Products**.
3. In the top-right corner, click the **Import** button.
4. Click **Add file** and select:
   ```
   C:\Users\ASUS\Downloads\Aula Dates Website\shopify_products_import.csv
   ```
5. Check the box **"Overwrite any current products that have the same handle"** (recommended to keep handles consistent).
6. Click **Upload and continue**.
7. Shopify will display a preview (Product title, variants, inventory, and images).
8. Click **Import products**.
9. Shopify will import all 51 products and variants in the background. You will receive an on-screen confirmation and an email summary once completed.

---

## 3. Product Catalog Structure in CSV

- **Categories Covered**:
  - `Dates` (Medjool, Ajwa, Safawi, Mabroom, Sukkari, Kalmi, Amber, Date Bites, etc.)
  - `Dry Fruits & Nuts` (Almonds, Cashews W180/W240/W320/JH/SP/BB, Walnuts, Pistachios, etc.)
  - `Figs & Raisins` (Anjeer Jumbo/Medium/Small, Afghani Raisins, Golden, Black Raisins)
  - `Superfood Seeds` (Chia, Pumpkin, Sunflower, Flax, Watermelon seeds)
  - `Dried Berries & Fruits` (Blueberries, Cranberries, Apricots, Prunes, Kiwi, Amla Candy)
- **Weight Variants**:
  - Standard items: `100 g`, `250 g`, `500 g`, `1 kg`
  - Date Bites: `250 g Box` (single fixed pack)
- **Pricing & Discounts**:
  - `Variant Price`: Active sale price in INR (e.g. ₹200 for 100g, ₹2,000 for 1kg)
  - `Variant Compare At Price`: Original retail price (reflects 15%–20% discount)
- **Images**:
  - Each item is pre-linked to its high-resolution hosted image URL so Shopify automatically imports the photos.
