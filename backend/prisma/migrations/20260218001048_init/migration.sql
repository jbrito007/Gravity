BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[Users] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [username] NVARCHAR(50) NOT NULL,
    [fullName] NVARCHAR(120) NOT NULL,
    [email] NVARCHAR(120),
    [passwordHash] NVARCHAR(255) NOT NULL,
    [isActive] BIT NOT NULL CONSTRAINT [Users_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Users_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2,
    [createdBy] UNIQUEIDENTIFIER,
    [updatedBy] UNIQUEIDENTIFIER,
    CONSTRAINT [Users_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Users_username_key] UNIQUE NONCLUSTERED ([username])
);

-- CreateTable
CREATE TABLE [dbo].[Roles] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [name] NVARCHAR(50) NOT NULL,
    [description] NVARCHAR(200),
    [isActive] BIT NOT NULL CONSTRAINT [Roles_isActive_df] DEFAULT 1,
    CONSTRAINT [Roles_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Roles_name_key] UNIQUE NONCLUSTERED ([name])
);

-- CreateTable
CREATE TABLE [dbo].[Permissions] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [code] NVARCHAR(80) NOT NULL,
    [description] NVARCHAR(200),
    [module] NVARCHAR(50) NOT NULL,
    CONSTRAINT [Permissions_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Permissions_code_key] UNIQUE NONCLUSTERED ([code])
);

-- CreateTable
CREATE TABLE [dbo].[UserRoles] (
    [userId] UNIQUEIDENTIFIER NOT NULL,
    [roleId] UNIQUEIDENTIFIER NOT NULL,
    CONSTRAINT [UserRoles_pkey] PRIMARY KEY CLUSTERED ([userId],[roleId])
);

-- CreateTable
CREATE TABLE [dbo].[RolePermissions] (
    [roleId] UNIQUEIDENTIFIER NOT NULL,
    [permissionId] UNIQUEIDENTIFIER NOT NULL,
    CONSTRAINT [RolePermissions_pkey] PRIMARY KEY CLUSTERED ([roleId],[permissionId])
);

-- CreateTable
CREATE TABLE [dbo].[RefreshTokens] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [userId] UNIQUEIDENTIFIER NOT NULL,
    [tokenHash] NVARCHAR(255) NOT NULL,
    [expiresAt] DATETIME2 NOT NULL,
    [revokedAt] DATETIME2,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [RefreshTokens_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [RefreshTokens_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Categories] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [name] NVARCHAR(80) NOT NULL,
    [isActive] BIT NOT NULL CONSTRAINT [Categories_isActive_df] DEFAULT 1,
    CONSTRAINT [Categories_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Categories_name_key] UNIQUE NONCLUSTERED ([name])
);

-- CreateTable
CREATE TABLE [dbo].[Warehouses] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [name] NVARCHAR(80) NOT NULL,
    [address] NVARCHAR(200),
    [isActive] BIT NOT NULL CONSTRAINT [Warehouses_isActive_df] DEFAULT 1,
    CONSTRAINT [Warehouses_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Warehouses_name_key] UNIQUE NONCLUSTERED ([name])
);

-- CreateTable
CREATE TABLE [dbo].[Products] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [sku] NVARCHAR(50) NOT NULL,
    [barcode] NVARCHAR(60),
    [name] NVARCHAR(160) NOT NULL,
    [description] NVARCHAR(400),
    [categoryId] UNIQUEIDENTIFIER,
    [unit] NVARCHAR(30) NOT NULL CONSTRAINT [Products_unit_df] DEFAULT 'UND',
    [cost] DECIMAL(18,2) NOT NULL CONSTRAINT [Products_cost_df] DEFAULT 0,
    [price] DECIMAL(18,2) NOT NULL CONSTRAINT [Products_price_df] DEFAULT 0,
    [taxRate] DECIMAL(5,2) NOT NULL CONSTRAINT [Products_taxRate_df] DEFAULT 0,
    [isActive] BIT NOT NULL CONSTRAINT [Products_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Products_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2,
    [createdBy] UNIQUEIDENTIFIER,
    [updatedBy] UNIQUEIDENTIFIER,
    CONSTRAINT [Products_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Products_sku_key] UNIQUE NONCLUSTERED ([sku])
);

-- CreateTable
CREATE TABLE [dbo].[ProductStocks] (
    [productId] UNIQUEIDENTIFIER NOT NULL,
    [warehouseId] UNIQUEIDENTIFIER NOT NULL,
    [qty] DECIMAL(18,2) NOT NULL CONSTRAINT [ProductStocks_qty_df] DEFAULT 0,
    [minQty] DECIMAL(18,2) NOT NULL CONSTRAINT [ProductStocks_minQty_df] DEFAULT 0,
    CONSTRAINT [ProductStocks_pkey] PRIMARY KEY CLUSTERED ([productId],[warehouseId])
);

-- CreateTable
CREATE TABLE [dbo].[InventoryMovements] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [movementType] NVARCHAR(20) NOT NULL,
    [referenceType] NVARCHAR(20) NOT NULL,
    [referenceId] UNIQUEIDENTIFIER,
    [fromWarehouseId] UNIQUEIDENTIFIER,
    [toWarehouseId] UNIQUEIDENTIFIER,
    [notes] NVARCHAR(300),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [InventoryMovements_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [createdBy] UNIQUEIDENTIFIER NOT NULL,
    CONSTRAINT [InventoryMovements_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[InventoryMovementDetails] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [movementId] UNIQUEIDENTIFIER NOT NULL,
    [productId] UNIQUEIDENTIFIER NOT NULL,
    [qty] DECIMAL(18,2) NOT NULL,
    [cost] DECIMAL(18,2) NOT NULL CONSTRAINT [InventoryMovementDetails_cost_df] DEFAULT 0,
    CONSTRAINT [InventoryMovementDetails_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Suppliers] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [name] NVARCHAR(160) NOT NULL,
    [phone] NVARCHAR(30),
    [email] NVARCHAR(120),
    [address] NVARCHAR(200),
    [isActive] BIT NOT NULL CONSTRAINT [Suppliers_isActive_df] DEFAULT 1,
    CONSTRAINT [Suppliers_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Purchases] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [supplierId] UNIQUEIDENTIFIER,
    [warehouseId] UNIQUEIDENTIFIER NOT NULL,
    [status] NVARCHAR(20) NOT NULL CONSTRAINT [Purchases_status_df] DEFAULT 'DRAFT',
    [subtotal] DECIMAL(18,2) NOT NULL CONSTRAINT [Purchases_subtotal_df] DEFAULT 0,
    [discountTotal] DECIMAL(18,2) NOT NULL CONSTRAINT [Purchases_discountTotal_df] DEFAULT 0,
    [taxTotal] DECIMAL(18,2) NOT NULL CONSTRAINT [Purchases_taxTotal_df] DEFAULT 0,
    [total] DECIMAL(18,2) NOT NULL CONSTRAINT [Purchases_total_df] DEFAULT 0,
    [invoiceNumber] NVARCHAR(50),
    [purchasedAt] DATETIME2 NOT NULL CONSTRAINT [Purchases_purchasedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Purchases_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [createdBy] UNIQUEIDENTIFIER NOT NULL,
    CONSTRAINT [Purchases_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[PurchaseDetails] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [purchaseId] UNIQUEIDENTIFIER NOT NULL,
    [productId] UNIQUEIDENTIFIER NOT NULL,
    [qty] DECIMAL(18,2) NOT NULL,
    [unitCost] DECIMAL(18,2) NOT NULL,
    [discount] DECIMAL(18,2) NOT NULL CONSTRAINT [PurchaseDetails_discount_df] DEFAULT 0,
    [taxRate] DECIMAL(5,2) NOT NULL CONSTRAINT [PurchaseDetails_taxRate_df] DEFAULT 0,
    [lineTotal] DECIMAL(18,2) NOT NULL,
    CONSTRAINT [PurchaseDetails_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[InvoiceSequences] (
    [warehouseId] UNIQUEIDENTIFIER NOT NULL,
    [nextNumber] BIGINT NOT NULL CONSTRAINT [InvoiceSequences_nextNumber_df] DEFAULT 1,
    [prefix] NVARCHAR(10) NOT NULL CONSTRAINT [InvoiceSequences_prefix_df] DEFAULT 'F',
    [padding] INT NOT NULL CONSTRAINT [InvoiceSequences_padding_df] DEFAULT 8,
    CONSTRAINT [InvoiceSequences_pkey] PRIMARY KEY CLUSTERED ([warehouseId])
);

-- CreateTable
CREATE TABLE [dbo].[Sales] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [warehouseId] UNIQUEIDENTIFIER NOT NULL,
    [cashSessionId] UNIQUEIDENTIFIER NOT NULL,
    [invoiceNumber] NVARCHAR(30) NOT NULL,
    [status] NVARCHAR(20) NOT NULL CONSTRAINT [Sales_status_df] DEFAULT 'COMPLETED',
    [subtotal] DECIMAL(18,2) NOT NULL CONSTRAINT [Sales_subtotal_df] DEFAULT 0,
    [discountTotal] DECIMAL(18,2) NOT NULL CONSTRAINT [Sales_discountTotal_df] DEFAULT 0,
    [taxTotal] DECIMAL(18,2) NOT NULL CONSTRAINT [Sales_taxTotal_df] DEFAULT 0,
    [total] DECIMAL(18,2) NOT NULL CONSTRAINT [Sales_total_df] DEFAULT 0,
    [notes] NVARCHAR(300),
    [soldAt] DATETIME2 NOT NULL CONSTRAINT [Sales_soldAt_df] DEFAULT CURRENT_TIMESTAMP,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Sales_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [createdBy] UNIQUEIDENTIFIER NOT NULL,
    CONSTRAINT [Sales_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Sales_invoiceNumber_key] UNIQUE NONCLUSTERED ([invoiceNumber])
);

-- CreateTable
CREATE TABLE [dbo].[SaleDetails] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [saleId] UNIQUEIDENTIFIER NOT NULL,
    [productId] UNIQUEIDENTIFIER NOT NULL,
    [qty] DECIMAL(18,2) NOT NULL,
    [unitPrice] DECIMAL(18,2) NOT NULL,
    [discount] DECIMAL(18,2) NOT NULL CONSTRAINT [SaleDetails_discount_df] DEFAULT 0,
    [taxRate] DECIMAL(5,2) NOT NULL CONSTRAINT [SaleDetails_taxRate_df] DEFAULT 0,
    [lineTotal] DECIMAL(18,2) NOT NULL,
    CONSTRAINT [SaleDetails_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Payments] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [saleId] UNIQUEIDENTIFIER NOT NULL,
    [method] NVARCHAR(20) NOT NULL,
    [amount] DECIMAL(18,2) NOT NULL,
    [reference] NVARCHAR(80),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Payments_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Payments_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[CashSessions] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [userId] UNIQUEIDENTIFIER NOT NULL,
    [warehouseId] UNIQUEIDENTIFIER NOT NULL,
    [openedAt] DATETIME2 NOT NULL CONSTRAINT [CashSessions_openedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [closedAt] DATETIME2,
    [openingAmount] DECIMAL(18,2) NOT NULL CONSTRAINT [CashSessions_openingAmount_df] DEFAULT 0,
    [closingAmountCounted] DECIMAL(18,2),
    [expectedCash] DECIMAL(18,2),
    [difference] DECIMAL(18,2),
    [status] NVARCHAR(20) NOT NULL CONSTRAINT [CashSessions_status_df] DEFAULT 'OPEN',
    CONSTRAINT [CashSessions_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[CashMovements] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [cashSessionId] UNIQUEIDENTIFIER NOT NULL,
    [type] NVARCHAR(20) NOT NULL,
    [amount] DECIMAL(18,2) NOT NULL,
    [reason] NVARCHAR(200) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [CashMovements_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [createdBy] UNIQUEIDENTIFIER NOT NULL,
    CONSTRAINT [CashMovements_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Products_sku_idx] ON [dbo].[Products]([sku]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Products_name_idx] ON [dbo].[Products]([name]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [ProductStocks_warehouseId_idx] ON [dbo].[ProductStocks]([warehouseId]);

-- AddForeignKey
ALTER TABLE [dbo].[UserRoles] ADD CONSTRAINT [UserRoles_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[Users]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[UserRoles] ADD CONSTRAINT [UserRoles_roleId_fkey] FOREIGN KEY ([roleId]) REFERENCES [dbo].[Roles]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[RolePermissions] ADD CONSTRAINT [RolePermissions_roleId_fkey] FOREIGN KEY ([roleId]) REFERENCES [dbo].[Roles]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[RolePermissions] ADD CONSTRAINT [RolePermissions_permissionId_fkey] FOREIGN KEY ([permissionId]) REFERENCES [dbo].[Permissions]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[RefreshTokens] ADD CONSTRAINT [RefreshTokens_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[Users]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[Products] ADD CONSTRAINT [Products_categoryId_fkey] FOREIGN KEY ([categoryId]) REFERENCES [dbo].[Categories]([id]) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[ProductStocks] ADD CONSTRAINT [ProductStocks_productId_fkey] FOREIGN KEY ([productId]) REFERENCES [dbo].[Products]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[ProductStocks] ADD CONSTRAINT [ProductStocks_warehouseId_fkey] FOREIGN KEY ([warehouseId]) REFERENCES [dbo].[Warehouses]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[InventoryMovementDetails] ADD CONSTRAINT [InventoryMovementDetails_movementId_fkey] FOREIGN KEY ([movementId]) REFERENCES [dbo].[InventoryMovements]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[InventoryMovementDetails] ADD CONSTRAINT [InventoryMovementDetails_productId_fkey] FOREIGN KEY ([productId]) REFERENCES [dbo].[Products]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[Purchases] ADD CONSTRAINT [Purchases_supplierId_fkey] FOREIGN KEY ([supplierId]) REFERENCES [dbo].[Suppliers]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Purchases] ADD CONSTRAINT [Purchases_warehouseId_fkey] FOREIGN KEY ([warehouseId]) REFERENCES [dbo].[Warehouses]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[PurchaseDetails] ADD CONSTRAINT [PurchaseDetails_purchaseId_fkey] FOREIGN KEY ([purchaseId]) REFERENCES [dbo].[Purchases]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[PurchaseDetails] ADD CONSTRAINT [PurchaseDetails_productId_fkey] FOREIGN KEY ([productId]) REFERENCES [dbo].[Products]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[InvoiceSequences] ADD CONSTRAINT [InvoiceSequences_warehouseId_fkey] FOREIGN KEY ([warehouseId]) REFERENCES [dbo].[Warehouses]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[Sales] ADD CONSTRAINT [Sales_warehouseId_fkey] FOREIGN KEY ([warehouseId]) REFERENCES [dbo].[Warehouses]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Sales] ADD CONSTRAINT [Sales_cashSessionId_fkey] FOREIGN KEY ([cashSessionId]) REFERENCES [dbo].[CashSessions]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[SaleDetails] ADD CONSTRAINT [SaleDetails_saleId_fkey] FOREIGN KEY ([saleId]) REFERENCES [dbo].[Sales]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[SaleDetails] ADD CONSTRAINT [SaleDetails_productId_fkey] FOREIGN KEY ([productId]) REFERENCES [dbo].[Products]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[Payments] ADD CONSTRAINT [Payments_saleId_fkey] FOREIGN KEY ([saleId]) REFERENCES [dbo].[Sales]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[CashSessions] ADD CONSTRAINT [CashSessions_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[Users]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[CashSessions] ADD CONSTRAINT [CashSessions_warehouseId_fkey] FOREIGN KEY ([warehouseId]) REFERENCES [dbo].[Warehouses]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[CashMovements] ADD CONSTRAINT [CashMovements_cashSessionId_fkey] FOREIGN KEY ([cashSessionId]) REFERENCES [dbo].[CashSessions]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
