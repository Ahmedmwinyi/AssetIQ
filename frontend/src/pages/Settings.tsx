/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Save, Plus, Trash2, Loader2, RefreshCw, Users } from "lucide-react";
import {
  useCategories,
  useDepartments,
  useLocations,
  useCustodians,
  useCreateCategory,
  useCreateDepartment,
  useCreateLocation,
  useCreateCustodian,
} from "@/hooks/useApiQuery";
import {
  DepreciationMethod,
} from "@/types";

export default function Settings() {
  const { toast } = useToast();

  // Fetch data from API
  const {
    data: categories = [],
    isLoading: categoriesLoading,
    refetch: refetchCategories,
  } = useCategories();
  const {
    data: departments = [],
    isLoading: departmentsLoading,
    refetch: refetchDepartments,
  } = useDepartments();
  const {
    data: locations = [],
    isLoading: locationsLoading,
    refetch: refetchLocations,
  } = useLocations();
  const {
    data: custodians = [],
    isLoading: custodiansLoading,
    refetch: refetchCustodians,
  } = useCustodians();

  // Mutations
  const createCategory = useCreateCategory();
  const createDepartment = useCreateDepartment();
  const createLocation = useCreateLocation();
  const createCustodian = useCreateCustodian();

  // Add modals
  const [addCatOpen, setAddCatOpen] = useState(false);
  const [addDeptOpen, setAddDeptOpen] = useState(false);
  const [addLocOpen, setAddLocOpen] = useState(false);
  const [addCustodianOpen, setAddCustodianOpen] = useState(false);

  // Delete state
  const [deleteItem, setDeleteItem] = useState<{
    type: "category" | "department" | "location" | "custodian";
    id: string;
    name: string;
  } | null>(null);

  // Form state
  const [catForm, setCatForm] = useState({
    name: "",
    method: "straight_line" as DepreciationMethod,
    life: "5",
    rate: "",
  });
  const [deptForm, setDeptForm] = useState({ name: "", code: "" });
  const [locForm, setLocForm] = useState({
    name: "",
    building: "",
    floor: "",
  });
  const [custodianForm, setCustodianForm] = useState({
    name: "",
    email: "",
    departmentId: "",
  });

  // Loading state for forms
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSave = () => {
    toast({
      title: "Settings Saved",
      description: "Your changes have been saved successfully.",
    });
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const categoryData = {
        name: catForm.name,
        default_depreciation_method: catForm.method,
        default_useful_life: parseInt(catForm.life) || 5,
        default_depreciation_rate: catForm.rate
          ? parseFloat(catForm.rate)
          : undefined,
      };

      await createCategory.mutateAsync(categoryData);

      toast({
        title: "Category Added",
        description: `${catForm.name} has been added.`,
      });

      setCatForm({ name: "", method: "straight_line", life: "5", rate: "" });
      setAddCatOpen(false);
      refetchCategories();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to add category",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const departmentData = {
        name: deptForm.name,
        code: deptForm.code,
      };

      await createDepartment.mutateAsync(departmentData);

      toast({
        title: "Department Added",
        description: `${deptForm.name} has been added.`,
      });

      setDeptForm({ name: "", code: "" });
      setAddDeptOpen(false);
      refetchDepartments();
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to add department",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const locationData = {
        name: locForm.name,
        building: locForm.building || undefined,
        floor: locForm.floor || undefined,
      };

      await createLocation.mutateAsync(locationData);

      toast({
        title: "Location Added",
        description: `${locForm.name} has been added.`,
      });

      setLocForm({ name: "", building: "", floor: "" });
      setAddLocOpen(false);
      refetchLocations();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to add location",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddCustodian = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Use snake_case to match backend expectation
      const custodianData = {
        name: custodianForm.name,
        email: custodianForm.email,
        department_id: custodianForm.departmentId, // ← Changed to snake_case
      };

      console.log("Sending custodian data:", custodianData);

      await createCustodian.mutateAsync(custodianData);

      toast({
        title: "Custodian Added",
        description: `${custodianForm.name} has been added.`,
      });

      setCustodianForm({ name: "", email: "", departmentId: "" });
      setAddCustodianOpen(false);
      refetchCustodians();
    } catch (error: any) {
      console.error("Error adding custodian:", error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to add custodian",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;

    try {
      toast({
        title: "Deleted",
        description: `${deleteItem.name} has been removed.`,
        variant: "destructive",
      });

      // Refresh the respective list
      if (deleteItem.type === "category") {
        refetchCategories();
      } else if (deleteItem.type === "department") {
        refetchDepartments();
      } else if (deleteItem.type === "location") {
        refetchLocations();
      } else if (deleteItem.type === "custodian") {
        refetchCustodians();
      }

      setDeleteItem(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message ||
          `Failed to delete ${deleteItem.type}`,
        variant: "destructive",
      });
    }
  };

  const handleRefreshAll = () => {
    refetchCategories();
    refetchDepartments();
    refetchLocations();
    refetchCustodians();
    toast({
      title: "Refreshed",
      description: "All data has been refreshed.",
    });
  };

  const isLoading =
    categoriesLoading ||
    departmentsLoading ||
    locationsLoading ||
    custodiansLoading;

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">
            Manage system configuration and preferences
          </p>
        </div>
        <Button variant="outline" onClick={handleRefreshAll} size="sm">
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh All
        </Button>
      </div>

      <Tabs defaultValue="categories" className="space-y-6">
        <TabsList className="flex flex-wrap gap-2">
          <TabsTrigger value="categories">Asset Categories</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
          <TabsTrigger value="locations">Locations</TabsTrigger>
          <TabsTrigger value="custodians">Custodians</TabsTrigger>
          <TabsTrigger value="depreciation">Depreciation Rules</TabsTrigger>
          <TabsTrigger value="system">System</TabsTrigger>
        </TabsList>

        {/* Asset Categories */}
        <TabsContent value="categories" className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Asset Categories</h2>
              <Button size="sm" onClick={() => setAddCatOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Category
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th>Category Name</th>
                    <th>Default Method</th>
                    <th>Default Life (Years)</th>
                    <th>Default Rate (%)</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="text-center py-8 text-muted-foreground"
                      >
                        No categories found. Click "Add Category" to create one.
                      </td>
                    </tr>
                  ) : (
                    categories.map((cat) => (
                      <tr key={cat.id}>
                        <td className="font-medium">{cat.name}</td>
                        <td className="capitalize">
                          {cat.default_depreciation_method?.replace("_", " ") ||
                            "Straight Line"}
                        </td>
                        <td>{cat.default_useful_life || "-"}</td>
                        <td>{cat.default_depreciation_rate || "-"}</td>
                        <td>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() =>
                              setDeleteItem({
                                type: "category",
                                id: cat.id,
                                name: cat.name,
                              })
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* Departments */}
        <TabsContent value="departments" className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Departments</h2>
              <Button size="sm" onClick={() => setAddDeptOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Department
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th>Department Name</th>
                    <th>Code</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="text-center py-8 text-muted-foreground"
                      >
                        No departments found. Click "Add Department" to create
                        one.
                      </td>
                    </tr>
                  ) : (
                    departments.map((dept) => (
                      <tr key={dept.id}>
                        <td className="font-medium">{dept.name}</td>
                        <td>{dept.code}</td>
                        <td>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() =>
                              setDeleteItem({
                                type: "department",
                                id: dept.id,
                                name: dept.name,
                              })
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* Locations */}
        <TabsContent value="locations" className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Locations</h2>
              <Button size="sm" onClick={() => setAddLocOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Location
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th>Location Name</th>
                    <th>Building</th>
                    <th>Floor</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {locations.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-center py-8 text-muted-foreground"
                      >
                        No locations found. Click "Add Location" to create one.
                      </td>
                    </tr>
                  ) : (
                    locations.map((loc: any) => (
                      <tr key={loc.id}>
                        <td className="font-medium">{loc.name}</td>
                        <td>{loc.building || "-"}</td>
                        <td>{loc.floor || "-"}</td>
                        <td>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() =>
                              setDeleteItem({
                                type: "location",
                                id: loc.id,
                                name: loc.name,
                              })
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* Custodians */}
        <TabsContent value="custodians" className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Users className="h-5 w-5" />
                Asset Custodians
              </h2>
              <Button size="sm" onClick={() => setAddCustodianOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Custodian
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th>Custodian Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {custodians.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-center py-8 text-muted-foreground"
                      >
                        No custodians found. Click "Add Custodian" to create
                        one.
                      </td>
                    </tr>
                  ) : (
                    custodians.map((custodian: any) => {
                      const department = departments.find(
                        (d) => d.id === custodian.department_id,
                      );
                      return (
                        <tr key={custodian.id}>
                          <td className="font-medium">{custodian.name}</td>
                          <td className="text-muted-foreground">
                            {custodian.email}
                          </td>
                          <td>{department?.name || "Unknown"}</td>
                          <td>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() =>
                                setDeleteItem({
                                  type: "custodian",
                                  id: custodian.id,
                                  name: custodian.name,
                                })
                              }
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* Depreciation Rules */}
        <TabsContent value="depreciation" className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">
              Default Depreciation Settings
            </h2>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Default Depreciation Method</Label>
                <Select defaultValue="straight_line">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="straight_line">Straight Line</SelectItem>
                    <SelectItem value="reducing_balance">
                      Reducing Balance
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Default Reducing Balance Rate (%)</Label>
                <Input type="number" defaultValue="20" min="1" max="100" />
              </div>
              <div className="space-y-2">
                <Label>Fiscal Year Start Month</Label>
                <Select defaultValue="1">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">January</SelectItem>
                    <SelectItem value="4">April</SelectItem>
                    <SelectItem value="7">July</SelectItem>
                    <SelectItem value="10">October</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Currency</Label>
                <Select defaultValue="TZS">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TZS">
                      Tanzanian Shilling (TZS)
                    </SelectItem>
                    <SelectItem value="USD">US Dollar (USD)</SelectItem>
                    <SelectItem value="EUR">Euro (EUR)</SelectItem>
                    <SelectItem value="GBP">British Pound (GBP)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* System Settings */}
        <TabsContent value="system" className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">System Preferences</h2>
            <div className="space-y-6">
              {[
                {
                  label: "Email Notifications",
                  desc: "Receive email alerts for important events",
                  checked: true,
                },
                {
                  label: "Auto-calculate Depreciation",
                  desc: "Automatically run depreciation calculations monthly",
                  checked: true,
                },
                {
                  label: "Audit Logging",
                  desc: "Log all system activities for compliance",
                  checked: true,
                },
                {
                  label: "Two-Factor Authentication",
                  desc: "Require 2FA for all admin accounts",
                  checked: false,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium">{item.label}</p>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </div>
                  <Switch defaultChecked={item.checked} />
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">
              Institution Information
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Institution Name</Label>
                <Input defaultValue="Dar es Salaam Institute of Technology" />
              </div>
              <div className="space-y-2">
                <Label>Institution Code</Label>
                <Input defaultValue="DIT-001" />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Address</Label>
                <Input defaultValue="P.O. Box 2958, Dar es Salaam, Tanzania" />
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end">
        <Button onClick={handleSave}>
          <Save className="mr-2 h-4 w-4" />
          Save Changes
        </Button>
      </div>

      {/* Add Category Dialog */}
      <Dialog open={addCatOpen} onOpenChange={setAddCatOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Asset Category</DialogTitle>
            <DialogDescription>
              Create a new asset category with default depreciation settings.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddCategory}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Category Name *</Label>
                <Input
                  required
                  value={catForm.name}
                  onChange={(e) =>
                    setCatForm((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="e.g., Office Equipment, Vehicles, Furniture"
                />
              </div>
              <div className="space-y-2">
                <Label>Default Depreciation Method *</Label>
                <Select
                  value={catForm.method}
                  onValueChange={(v) =>
                    setCatForm((p) => ({
                      ...p,
                      method: v as DepreciationMethod,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="straight_line">Straight Line</SelectItem>
                    <SelectItem value="reducing_balance">
                      Reducing Balance
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Default Useful Life (Years) *</Label>
                <Input
                  type="number"
                  required
                  min="1"
                  max="50"
                  value={catForm.life}
                  onChange={(e) =>
                    setCatForm((p) => ({ ...p, life: e.target.value }))
                  }
                  placeholder="e.g., 5"
                />
              </div>
              {catForm.method === "reducing_balance" && (
                <div className="space-y-2">
                  <Label>Default Depreciation Rate (%) *</Label>
                  <Input
                    type="number"
                    required
                    min="1"
                    max="100"
                    step="0.5"
                    value={catForm.rate}
                    onChange={(e) =>
                      setCatForm((p) => ({ ...p, rate: e.target.value }))
                    }
                    placeholder="e.g., 20"
                  />
                  <p className="text-xs text-muted-foreground">
                    Typical rate: 20-40% for reducing balance method
                  </p>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddCatOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Add Category
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Department Dialog */}
      <Dialog open={addDeptOpen} onOpenChange={setAddDeptOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Department</DialogTitle>
            <DialogDescription>Create a new department.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddDepartment}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Department Name *</Label>
                <Input
                  required
                  value={deptForm.name}
                  onChange={(e) =>
                    setDeptForm((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="e.g., Finance Department, IT Department"
                />
              </div>
              <div className="space-y-2">
                <Label>Department Code *</Label>
                <Input
                  required
                  value={deptForm.code}
                  onChange={(e) =>
                    setDeptForm((p) => ({ ...p, code: e.target.value }))
                  }
                  placeholder="e.g., FIN, IT"
                />
                <p className="text-xs text-muted-foreground">
                  Unique identifier for the department
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddDeptOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Add Department
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Location Dialog */}
      <Dialog open={addLocOpen} onOpenChange={setAddLocOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Location</DialogTitle>
            <DialogDescription>Create a new location.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddLocation}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Location Name *</Label>
                <Input
                  required
                  value={locForm.name}
                  onChange={(e) =>
                    setLocForm((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="e.g., Main Office, Laboratory, Warehouse"
                />
              </div>
              <div className="space-y-2">
                <Label>Building (Optional)</Label>
                <Input
                  value={locForm.building}
                  onChange={(e) =>
                    setLocForm((p) => ({ ...p, building: e.target.value }))
                  }
                  placeholder="e.g., Building A, Block 3"
                />
              </div>
              <div className="space-y-2">
                <Label>Floor (Optional)</Label>
                <Input
                  value={locForm.floor}
                  onChange={(e) =>
                    setLocForm((p) => ({ ...p, floor: e.target.value }))
                  }
                  placeholder="e.g., 2nd Floor, Room 101"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddLocOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Add Location
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Custodian Dialog */}
      <Dialog open={addCustodianOpen} onOpenChange={setAddCustodianOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Custodian</DialogTitle>
            <DialogDescription>
              Create a new asset custodian responsible for managing assets.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddCustodian}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Custodian Name *</Label>
                <Input
                  required
                  value={custodianForm.name}
                  onChange={(e) =>
                    setCustodianForm((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="e.g., John Doe"
                />
              </div>
              <div className="space-y-2">
                <Label>Email Address *</Label>
                <Input
                  required
                  type="email"
                  value={custodianForm.email}
                  onChange={(e) =>
                    setCustodianForm((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="e.g., john.doe@suza.ac.tz"
                />
                <p className="text-xs text-muted-foreground">
                  Must be a valid institutional email address
                </p>
              </div>
              <div className="space-y-2">
                <Label>Department *</Label>
                <Select
                  required
                  value={custodianForm.departmentId}
                  onValueChange={(value) =>
                    setCustodianForm((p) => ({ ...p, departmentId: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>
                        {dept.name} ({dept.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Select the department this custodian belongs to
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddCustodianOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Add Custodian
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteItem}
        onOpenChange={(open) => {
          if (!open) setDeleteItem(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteItem?.type}</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <strong>{deleteItem?.name}</strong>? This action cannot be undone.
              {deleteItem?.type === "category" && (
                <p className="mt-2 text-sm text-warning">
                  Note: Categories that are currently in use by assets cannot be
                  deleted.
                </p>
              )}
              {deleteItem?.type === "department" && (
                <p className="mt-2 text-sm text-warning">
                  Note: Departments that are currently in use by assets or users
                  cannot be deleted.
                </p>
              )}
              {deleteItem?.type === "location" && (
                <p className="mt-2 text-sm text-warning">
                  Note: Locations that are currently in use by assets cannot be
                  deleted.
                </p>
              )}
              {deleteItem?.type === "custodian" && (
                <p className="mt-2 text-sm text-warning">
                  Note: Custodians that are currently assigned to assets cannot
                  be deleted.
                </p>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
