import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { StatCard } from "@/components/StatCard";
import { useProducts } from "@/hooks/useProducts";
import { useSales } from "@/hooks/useSales";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Package, DollarSign, TrendingUp, AlertTriangle, ShoppingCart } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { format, subDays, startOfDay } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { products, isLoading: productsLoading } = useProducts();
  const { sales, isLoading: salesLoading } = useSales();

  const isLoading = productsLoading || salesLoading;

  const stats = useMemo(() => {
    const totalProducts = products.length;
    const totalSales = sales.reduce((sum, s) => sum + s.sale_price * s.quantity_sold, 0);
    const totalCost = sales.reduce((sum, s) => sum + s.cost_price * s.quantity_sold, 0);
    const totalProfit = totalSales - totalCost;
    const lowStockProducts = products.filter((p) => p.quantity > 0 && p.quantity <= 10);
    const outOfStock = products.filter((p) => p.quantity === 0);

    return { totalProducts, totalSales, totalProfit, lowStockProducts, outOfStock };
  }, [products, sales]);

  const chartData = useMemo(() => {
    const days = 7;
    return Array.from({ length: days }, (_, i) => {
      const date = startOfDay(subDays(new Date(), days - 1 - i));
      const daySales = sales.filter(
        (s) => startOfDay(new Date(s.created_at)).getTime() === date.getTime()
      );
      const revenue = daySales.reduce((sum, s) => sum + s.sale_price * s.quantity_sold, 0);
      const profit = daySales.reduce(
        (sum, s) => sum + (s.sale_price - s.cost_price) * s.quantity_sold,
        0
      );
      return { date: format(date, "MMM dd"), revenue, profit };
    });
  }, [sales]);

  const topProducts = useMemo(() => {
    const productSales = new Map<string, number>();
    sales.forEach((s) => {
      productSales.set(s.product_id, (productSales.get(s.product_id) || 0) + s.quantity_sold);
    });
    return products
      .map((p) => ({ ...p, totalSold: productSales.get(p.id) || 0 }))
      .sort((a, b) => b.totalSold - a.totalSold)
      .slice(0, 5);
  }, [products, sales]);

  const navigate = useNavigate();

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="rounded-3xl border border-border/50 bg-gradient-to-br from-slate-950/80 via-slate-900 to-slate-800 p-6 text-white shadow-lg shadow-slate-900/20">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Smart Inventory AI</p>
              <h1 className="text-3xl font-bold">Dashboard</h1>
              <p className="mt-2 text-sm text-slate-300">See stock health, sales trends, and manage your store faster.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => navigate("/add-product")}>Add Product</Button>
              <Button onClick={() => navigate("/scanner")}>Open AI Scanner</Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Products"
            value={stats.totalProducts}
            icon={<Package className="h-5 w-5" />}
          />
          <StatCard
            title="Total Sales"
            value={`₹${stats.totalSales.toFixed(2)}`}
            icon={<ShoppingCart className="h-5 w-5" />}
          />
          <StatCard
            title="Total Profit"
            value={`₹${stats.totalProfit.toFixed(2)}`}
            icon={<TrendingUp className="h-5 w-5" />}
            trend={stats.totalProfit >= 0 ? "Profitable" : "Loss"}
            trendUp={stats.totalProfit >= 0}
          />
          <StatCard
            title="Low Stock Alerts"
            value={stats.lowStockProducts.length}
            icon={<AlertTriangle className="h-5 w-5" />}
            trend={stats.outOfStock.length > 0 ? `${stats.outOfStock.length} out of stock` : "All stocked"}
            trendUp={stats.outOfStock.length === 0}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-border/50 animate-fade-in">
            <CardHeader>
              <CardTitle className="text-base">Revenue (Last 7 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" fontSize={12} stroke="hsl(var(--muted-foreground))" />
                  <YAxis fontSize={12} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "13px",
                    }}
                  />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border-border/50 animate-fade-in">
            <CardHeader>
              <CardTitle className="text-base">Profit Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" fontSize={12} stroke="hsl(var(--muted-foreground))" />
                  <YAxis fontSize={12} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "13px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="profit"
                    stroke="hsl(var(--success))"
                    strokeWidth={2}
                    dot={{ fill: "hsl(var(--success))", strokeWidth: 2, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-border/50 animate-fade-in">
            <CardHeader>
              <CardTitle className="text-base">Top Selling Products</CardTitle>
            </CardHeader>
            <CardContent>
              {topProducts.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No sales data yet. Record your first sale!</p>
              ) : (
                <div className="space-y-3">
                  {topProducts.map((p, i) => (
                    <div key={p.id} className="flex items-center justify-between py-2">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-muted-foreground w-5">{i + 1}</span>
                        <div>
                          <p className="text-sm font-medium">{p.name}</p>
                          <p className="text-xs text-muted-foreground">{p.category}</p>
                        </div>
                      </div>
                      <Badge variant="secondary">{p.totalSold} sold</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/50 animate-fade-in">
            <CardHeader>
              <CardTitle className="text-base">Low Stock Alerts</CardTitle>
            </CardHeader>
            <CardContent>
              {stats.lowStockProducts.length === 0 && stats.outOfStock.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">All products are well stocked!</p>
              ) : (
                <div className="space-y-3">
                  {stats.outOfStock.map((p) => (
                    <div key={p.id} className="flex items-center justify-between py-2">
                      <div>
                        <p className="text-sm font-medium">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.category}</p>
                      </div>
                      <Badge variant="destructive">Out of Stock</Badge>
                    </div>
                  ))}
                  {stats.lowStockProducts.map((p) => (
                    <div key={p.id} className="flex items-center justify-between py-2">
                      <div>
                        <p className="text-sm font-medium">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.category}</p>
                      </div>
                      <Badge className="bg-warning/10 text-warning border-warning/20">
                        {p.quantity} left
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
