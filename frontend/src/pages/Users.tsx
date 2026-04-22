/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useMemo } from "react";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Plus, Edit, Trash2, Loader2 } from "lucide-react";
import { User, UserRole } from "@/types";
import { useToast } from "@/hooks/use-toast";
import {
  useUsers,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
  useDepartments,
} from "@/hooks/useApiQuery";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

// Helper to transform user from snake_case to camelCase
const transformUser = (rawUser: any): User => {
  return {
    id: rawUser.id,
    name: rawUser.name,
    email: rawUser.email,
    role: rawUser.role,
    department: rawUser.department || rawUser.department_id,
    createdAt: rawUser.created_at || rawUser.createdAt,
    avatar: rawUser.avatar,
  };
};

export default function Users() {
  const { data: rawUsers = [], isLoading: usersLoading } = useUsers();
  const { data: departments = [], isLoading: departmentsLoading } =
    useDepartments();
  const createUserMutation = useCreateUser();
  const updateUserMutation = useUpdateUser();
  const deleteUserMutation = useDeleteUser();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "" as string,
    departmentId: "none", // Changed from "" to "none"
  });
  const { toast } = useToast();

  // Transform users
  const users = useMemo(() => {
    if (!rawUsers.length) return [];
    return rawUsers.map(transformUser);
  }, [rawUsers]);

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case "admin":
        return "bg-destructive/10 text-destructive";
      case "asset_officer":
        return "bg-info/10 text-info";
      case "accountant":
        return "bg-success/10 text-success";
      case "hod":
        return "bg-warning/10 text-warning";
      case "auditor":
        return "bg-primary/10 text-primary";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    // Find department ID from department name
    const department = departments.find((d) => d.name === user.department);
    setFormData({
      name: user.name,
      email: user.email,
      role: user.role,
      departmentId: department?.id || "none", // Use "none" instead of empty string
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await updateUserMutation.mutateAsync({
        id: editingUser.id,
        data: {
          name: formData.name,
          email: formData.email,
          role: formData.role,
          departmentId:
            formData.departmentId === "none"
              ? undefined
              : formData.departmentId,
        },
      });
      toast({
        title: "User Updated",
        description: `${formData.name} has been updated successfully.`,
      });
      setIsEditOpen(false);
      setEditingUser(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to update user.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteUser) return;
    try {
      await deleteUserMutation.mutateAsync(deleteUser.id);
      toast({
        title: "User Deleted",
        description: `${deleteUser.name} has been removed.`,
        variant: "destructive",
      });
      setDeleteUser(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to delete user.",
        variant: "destructive",
      });
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const name = (form.elements.namedItem("add-name") as HTMLInputElement)
      .value;
    const email = (form.elements.namedItem("add-email") as HTMLInputElement)
      .value;
    const role =
      (form.elements.namedItem("add-role") as HTMLSelectElement)?.value ||
      "asset_officer";
    const departmentId = (
      form.elements.namedItem("add-department") as HTMLSelectElement
    )?.value;

    try {
      await createUserMutation.mutateAsync({
        name,
        email,
        role,
        departmentId: departmentId === "none" ? undefined : departmentId,
      });
      toast({
        title: "User Created",
        description: "New user has been added successfully.",
      });
      setIsAddOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to create user.",
        variant: "destructive",
      });
    }
  };

  const isLoading = usersLoading || departmentsLoading;

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <LoadingSpinner size="lg" variant="dots" text="Loading users..." />
      </div>
    );
  }

  const columns = [
    {
      key: "name",
      header: "Name",
      sortable: true,
      render: (user: User) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground font-medium">
            {user.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)}
          </div>
          <div>
            <p className="font-medium">{user.name}</p>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      sortable: true,
      render: (user: User) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${getRoleBadgeColor(user.role)}`}
        >
          {user.role.replace("_", " ")}
        </span>
      ),
    },
    {
      key: "department",
      header: "Department",
      render: (user: User) => {
        const department = departments.find((d) => d.name === user.department);
        return department?.name || user.department || "-";
      },
    },
    {
      key: "createdAt",
      header: "Created",
      sortable: true,
      render: (user: User) => {
        if (!user.createdAt) return "-";
        return new Date(user.createdAt).toLocaleDateString();
      },
    },
    {
      key: "actions",
      header: "Actions",
      render: (user: User) => (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(user);
            }}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              setDeleteUser(user);
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  // Role counts
  const roleCounts = {
    admin: users.filter((u) => u.role === "admin").length,
    asset_officer: users.filter((u) => u.role === "asset_officer").length,
    accountant: users.filter((u) => u.role === "accountant").length,
    hod: users.filter((u) => u.role === "hod").length,
    auditor: users.filter((u) => u.role === "auditor").length,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground">
            Manage system users and their roles
          </p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add User
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New User</DialogTitle>
              <DialogDescription>
                Create a new user account with assigned role and permissions.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddUser}>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="add-name">Full Name *</Label>
                  <Input
                    id="add-name"
                    name="add-name"
                    placeholder="Enter full name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="add-email">Email *</Label>
                  <Input
                    id="add-email"
                    name="add-email"
                    type="email"
                    placeholder="user@institution.edu"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="add-role">Role *</Label>
                  <Select name="add-role" defaultValue="asset_officer">
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">System Admin</SelectItem>
                      <SelectItem value="asset_officer">
                        Asset Officer
                      </SelectItem>
                      <SelectItem value="accountant">Accountant</SelectItem>
                      <SelectItem value="hod">Head of Department</SelectItem>
                      <SelectItem value="auditor">Internal Auditor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="add-department">Department</Label>
                  <Select name="add-department" defaultValue="none">
                    <SelectTrigger>
                      <SelectValue placeholder="Select department (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name} {dept.code ? `(${dept.code})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Assign a department to HOD or Asset Officer roles
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createUserMutation.isPending}>
                  {createUserMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Create User
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Role Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize bg-destructive/10 text-destructive">
              System Admin
            </span>
            <span className="text-2xl font-bold">{roleCounts.admin}</span>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize bg-info/10 text-info">
              Asset Officer
            </span>
            <span className="text-2xl font-bold">
              {roleCounts.asset_officer}
            </span>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize bg-success/10 text-success">
              Accountant
            </span>
            <span className="text-2xl font-bold">{roleCounts.accountant}</span>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize bg-warning/10 text-warning">
              Head of Dept
            </span>
            <span className="text-2xl font-bold">{roleCounts.hod}</span>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize bg-primary/10 text-primary">
              Auditor
            </span>
            <span className="text-2xl font-bold">{roleCounts.auditor}</span>
          </div>
        </div>
      </div>

      <DataTable
        data={users}
        columns={columns}
        searchKey="name"
        searchPlaceholder="Search users..."
      />

      {/* Edit Dialog */}
      <Dialog
        open={isEditOpen}
        onOpenChange={(open) => {
          setIsEditOpen(open);
          if (!open) setEditingUser(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>Update user details and role.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit}>
            {editingUser && (
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, name: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email *</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, email: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Role *</Label>
                  <Select
                    value={formData.role}
                    onValueChange={(v) =>
                      setFormData((p) => ({ ...p, role: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">System Admin</SelectItem>
                      <SelectItem value="asset_officer">
                        Asset Officer
                      </SelectItem>
                      <SelectItem value="accountant">Accountant</SelectItem>
                      <SelectItem value="hod">Head of Department</SelectItem>
                      <SelectItem value="auditor">Internal Auditor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Department</Label>
                  <Select
                    value={formData.departmentId}
                    onValueChange={(v) =>
                      setFormData((p) => ({ ...p, departmentId: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select department (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name} {dept.code ? `(${dept.code})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Department assignment is required for HOD role
                  </p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updateUserMutation.isPending}>
                {updateUserMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteUser}
        onOpenChange={(open) => {
          if (!open) setDeleteUser(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <strong>{deleteUser?.name}</strong>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteUserMutation.isPending}
            >
              {deleteUserMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
