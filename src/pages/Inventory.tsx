import { useMemo, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useProducts, Product } from "@/hooks/useProducts";
import { useSales, Sale } from "@/hooks/useSales";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Search,
  Edit2,
  Trash2,
  ShoppingCart,
  ArrowUpDown,
  Package,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";

const CATEGORIES = [
  "Electronics",
  "Clothing",
  "Food & Beverages",
  "Health & Beauty",
  "Home & Garden",
  "Sports",
  "Toys",
  "General",
];

type SortKey = "name" | "price" | "quantity" | "category";

export default function Inventory() {
  const { products, isLoading, updateProduct, deleteProduct } = useProducts();
  const { sales, isLoading: salesLoading, addSale, updateSale, deleteSale } = useSales();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [saleProduct, setSaleProduct] = useState<Product | null>(null);
  const [saleQty, setSaleQty] = useState(1);
  const [saleCreatedAt, setSaleCreatedAt] = useState(() => {
    const local = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  });
  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [editSaleQty, setEditSaleQty] = useState(1);
  const [editSalePrice, setEditSalePrice] = useState(0);
  const [editSaleCostPrice, setEditSaleCostPrice] = useState(0);
  const [editSaleCreatedAt, setEditSaleCreatedAt] = useState(() => {
    const local = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  });

  const [editForm, setEditForm] = useState({
    name: "",
    category: "",
    price: 0,
    cost_price: 0,
    quantity: 0,
  });

  const stats = useMemo(() => {
    const totalProducts = products.length;
    const totalSales = sales.length;
    const lowStockProducts = products.filter((p) => p.quantity > 0 && p.quantity <= 10);
    const outOfStock = products.filter((p) => p.quantity === 0);
    return { totalProducts, totalSales, lowStockProducts, outOfStock };
  }, [products, sales]);

  const filtered = products
    .filter(
      (p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.category?.toLowerCase().includes(search.toLowerCase()) ?? false)
    )
    .filter((p) => (categoryFilter ? p.category === categoryFilter : true))
    .sort((a, b) => {
      const aVal = a[sortKey] ?? "";
      const bVal = b[sortKey] ?? "";
      if (typeof aVal === "number" && typeof bVal === "number")
        return sortAsc ? aVal - bVal : bVal - aVal;
      return sortAsc
        ? String(aVal).localeCompare(String(bVal))
        : String(bVal).localeCompare(String(aVal));
    });

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const getStockBadge = (qty: number) => {
    if (qty === 0) return <Badge variant="destructive">Out of Stock</Badge>;
    if (qty <= 10) return <Badge className="bg-warning/10 text-warning border-warning/20">Low Stock</Badge>;
    return <Badge className="bg-success/10 text-success border-success/20">In Stock</Badge>;
  };

  const openEdit = (p: Product) => {
    setEditProduct(p);
    setEditForm({
      name: p.name,
      category: p.category ?? "",
      price: p.price,
      cost_price: p.cost_price,
      quantity: p.quantity,
    });
  };

  const openSaleDialog = (p: Product) => {
    setSaleProduct(p);
    setSaleQty(1);
    const local = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
    setSaleCreatedAt(local.toISOString().slice(0, 16));
  };

  const openEditSale = (sale: Sale) => {
    const product = products.find((p) => p.id === sale.product_id) ?? null;
    setEditingSale(sale);
    setEditSaleQty(sale.quantity_sold);
    setEditSalePrice(sale.sale_price);
    setEditSaleCostPrice(sale.cost_price);
    const localDate = new Date(sale.created_at);
    const tzAdjusted = new Date(localDate.getTime() - localDate.getTimezoneOffset() * 60000);
    setEditSaleCreatedAt(tzAdjusted.toISOString().slice(0, 16));
    if (product) {
      setSaleProduct(product);
    }
  };

  const handleUpdate = () => {
    if (!editProduct) return;
    updateProduct.mutate({ id: editProduct.id, ...editForm });
    setEditProduct(null);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this product?")) {
      deleteProduct.mutate(id);
    }
  };

  const handleSale = () => {
    if (!saleProduct) return;
    if (saleQty > saleProduct.quantity) {
      toast.error("Not enough stock");
      return;
    }
    addSale.mutate({
      product_id: saleProduct.id,
      quantity_sold: saleQty,
      sale_price: saleProduct.price,
      cost_price: saleProduct.cost_price,
      created_at: new Date(saleCreatedAt).toISOString(),
    });
    updateProduct.mutate({
      id: saleProduct.id,
      quantity: saleProduct.quantity - saleQty,
    });
    setSaleProduct(null);
    setSaleQty(1);
  };

  const handleUpdateSale = () => {
    if (!editingSale) return;
    updateSale.mutate({
      id: editingSale.id,
      quantity_sold: editSaleQty,
      sale_price: editSalePrice,
      cost_price: editSaleCostPrice,
      created_at: new Date(editSaleCreatedAt).toISOString(),
    });
    setEditingSale(null);
  };

  const handleDeleteSale = (saleId: string) => {
    if (confirm("Delete this sale record and restore stock?")) {
      deleteSale.mutate(saleId);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Inventory</h1>
            <p className="text-muted-foreground">Manage products, low-stock warnings, and recorded sales.</p>
          </div>
          <div className="flex gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 w-64"
              />
            </div>
            <Button onClick={() => navigate("/add-product")}>
              <Package className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </div>

          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-sm">Low Stock</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">{stats.lowStockProducts.length}</CardContent>
          </Card>
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-sm">Out of Stock</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">{stats.outOfStock.length}</CardContent>
          </Card>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-sm font-medium text-foreground">Filter by category:</span>
          <Button
            variant={categoryFilter === "" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setCategoryFilter("")}
          >
            All
          </Button>
          {CATEGORIES.map((category) => (
            <Button
              key={category}
              variant={categoryFilter === category ? "secondary" : "outline"}
              size="sm"
              onClick={() => setCategoryFilter(category)}
            >
              {category}
            </Button>
          ))}
        </div>

        <Card className="border-border/50">
          <CardContent className="p-0">
            {filtered.length === 0 ? (
              <div className="py-16 text-center">
                <Package className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground">No products found</p>
                <Button variant="outline" className="mt-4" onClick={() => navigate("/add-product")}>
                  Add your first product
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="cursor-pointer" onClick={() => handleSort("name")}>
                        <div className="flex items-center gap-1">Name <ArrowUpDown className="h-3 w-3" /></div>
                      </TableHead>
                      <TableHead className="cursor-pointer" onClick={() => handleSort("category")}>
                        <div className="flex items-center gap-1">Category <ArrowUpDown className="h-3 w-3" /></div>
                      </TableHead>
                      <TableHead className="cursor-pointer" onClick={() => handleSort("price")}>
                        <div className="flex items-center gap-1">Price <ArrowUpDown className="h-3 w-3" /></div>
                      </TableHead>
                      <TableHead>Cost</TableHead>
                      <TableHead className="cursor-pointer" onClick={() => handleSort("quantity")}>
                        <div className="flex items-center gap-1">Stock <ArrowUpDown className="h-3 w-3" /></div>
                      </TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Profit/Unit</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.name}</TableCell>
                        <TableCell className="text-muted-foreground">{p.category}</TableCell>
                        <TableCell>₹{p.price.toFixed(2)}</TableCell>
                        <TableCell className="text-muted-foreground">₹{p.cost_price.toFixed(2)}</TableCell>
                        <TableCell>{p.quantity}</TableCell>
                        <TableCell>{getStockBadge(p.quantity)}</TableCell>
                        <TableCell>
                          <span className={p.price - p.cost_price >= 0 ? "text-success" : "text-destructive"}>
                            ₹{(p.price - p.cost_price).toFixed(2)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => openSaleDialog(p)}
                              disabled={p.quantity === 0}
                            >
                              <ShoppingCart className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => openEdit(p)}>
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => handleDelete(p.id)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold">Sales History</h2>
                <p className="text-sm text-muted-foreground">View, edit, or delete recorded sales.</p>
              </div>
            </div>
            {salesLoading ? (
              <p className="text-sm text-muted-foreground">Loading sales...</p>
            ) : sales.length === 0 ? (
              <p className="text-sm text-muted-foreground">No sales recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Sale Price</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...sales]
                      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                      .map((sale) => {
                        const product = products.find((p) => p.id === sale.product_id);
                        return (
                          <TableRow key={sale.id}>
                            <TableCell>{new Date(sale.created_at).toLocaleString()}</TableCell>
                            <TableCell className="text-muted-foreground">{product ? product.name : "Unknown product"}</TableCell>
                            <TableCell>{sale.quantity_sold}</TableCell>
                            <TableCell>₹{sale.sale_price.toFixed(2)}</TableCell>
                            <TableCell>₹{(sale.sale_price * sale.quantity_sold).toFixed(2)}</TableCell>
                            <TableCell>
                              <div className="flex items-center justify-end gap-1">
                                <Button size="icon" variant="ghost" onClick={() => openEditSale(sale)}>
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                                <Button size="icon" variant="ghost" onClick={() => handleDeleteSale(sale.id)}>
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editProduct} onOpenChange={() => setEditProduct(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={editForm.category} onValueChange={(value) => setEditForm({ ...editForm, category: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Price</Label>
                <Input type="number" step="0.01" value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: +e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Cost Price</Label>
                <Input type="number" step="0.01" value={editForm.cost_price} onChange={(e) => setEditForm({ ...editForm, cost_price: +e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input type="number" value={editForm.quantity} onChange={(e) => setEditForm({ ...editForm, quantity: +e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditProduct(null)}>Cancel</Button>
            <Button onClick={handleUpdate} disabled={updateProduct.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sale Dialog */}
      <Dialog open={!!saleProduct} onOpenChange={() => setSaleProduct(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Sale — {saleProduct?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Date & Time</Label>
              <Input
                type="datetime-local"
                value={saleCreatedAt}
                onChange={(e) => setSaleCreatedAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Quantity (max: {saleProduct?.quantity})</Label>
              <Input
                type="number"
                min={1}
                max={saleProduct?.quantity}
                value={saleQty}
                onChange={(e) => setSaleQty(+e.target.value)}
              />
            </div>
            {saleProduct && (
              <div className="text-sm text-muted-foreground">
                <p>Revenue: ₹{(saleProduct.price * saleQty).toFixed(2)}</p>
                <p className="text-success">
                  Profit: ₹{((saleProduct.price - saleProduct.cost_price) * saleQty).toFixed(2)}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaleProduct(null)}>Cancel</Button>
            <Button onClick={handleSale} disabled={addSale.isPending}>Record Sale</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingSale} onOpenChange={() => setEditingSale(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Sale</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Product</Label>
              <Input value={products.find((p) => p.id === editingSale?.product_id)?.name ?? "Unknown product"} disabled />
            </div>
            <div className="space-y-2">
              <Label>Date & Time</Label>
              <Input
                type="datetime-local"
                value={editSaleCreatedAt}
                onChange={(e) => setEditSaleCreatedAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input
                type="number"
                min={1}
                value={editSaleQty}
                onChange={(e) => setEditSaleQty(+e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Sale Price</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={editSalePrice}
                  onChange={(e) => setEditSalePrice(+e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Cost Price</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={editSaleCostPrice}
                  onChange={(e) => setEditSaleCostPrice(+e.target.value)}
                />
              </div>
            </div>
            {editingSale && (
              <div className="text-sm text-muted-foreground">
                <p>Total: ₹{(editSalePrice * editSaleQty).toFixed(2)}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingSale(null)}>Cancel</Button>
            <Button onClick={handleUpdateSale} disabled={updateSale.isPending}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
