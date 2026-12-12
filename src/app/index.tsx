import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  addItem,
  deleteItem,
  ItemStatus,
  LostFoundItem,
  subscribeToItems,
  toggleItemStatus,
  updateItem,
} from "../services/itemService";

type FilterOptions = "All" | ItemStatus;

export default function HomeScreen() {
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<FilterOptions>("All");

  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState<string>("");
  const [location, setLocation] = useState<string>("");
  const [contact, setContact] = useState<string>("");
  const [status, setStatus] = useState<ItemStatus>("Lost");
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = subscribeToItems(
      (data) => {
        setItems(data);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore Listener error:", error);
        Alert.alert("Connection Error", "Could not sync with Firebase.");
        setLoading(false);
      },
    );
    return () => unsubscribe();
  }, []);

  const filteredItems = useMemo(() => {
    if (filter === "All") return items;
    return items.filter((item) => item.status === filter);
  }, [items, filter]);

  const lostCount = items.filter((i) => i.status === "Lost").length;
  const foundCount = items.filter((i) => i.status === "Found").length;

  const openCreateModal = () => {
    setEditingId(null);
    setTitle("");
    setLocation("");
    setContact("");
    setStatus("Lost");
    setModalVisible(true);
  };

  const openEditModal = (item: LostFoundItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setLocation(item.location);
    setContact(item.contact);
    setStatus(item.status);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!title.trim() || !location.trim() || !contact.trim()) {
      Alert.alert("Missing Fileds", "Please fill in all fields before saving.");
      return;
    }

    try {
      setSubmitting(true);
      if (editingId) {
        await updateItem(editingId, { title, location, contact, status });
      } else {
        await addItem({ title, location, contact, status });
      }
      setModalVisible(false);
    } catch (error) {
      console.error("Save Error:", error);
      Alert.alert("Error", "Failed to save item to Firebase.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogleStatus = async (item: LostFoundItem) => {
    try {
      await toggleItemStatus(item.id, item.status);
    } catch (error) {
      console.error("Toggle Error:", error);
      Alert.alert("Error", "Could not update status");
    }
  };

  const handleDelete = (item: LostFoundItem) => {
    Alert.alert(
      "Delete Notice",
      `Are you sure you want to delete "${item.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteItem(item.id);
            } catch (error) {
              console.error("Delete Error:", error);
              Alert.alert("Error", "Could not delete item.");
            }
          },
        },
      ],
    );
  };

  const renderItem = ({ item }: { item: LostFoundItem }) => {
    const isLost = item.status === "Lost";

    return (
      <View style={styles.itemContainer}>
        <View style={styles.itemInfo}>
          <View style={styles.itemTitleContainer}>
            <Text style={styles.itemTitle}>{item.title}</Text>
          </View>
          <View
            style={[
              styles.itemStatusContainer,
              isLost ? styles.lost : styles.found,
            ]}
          >
            <Text
              style={[
                styles.itemStatus,
                isLost ? styles.lostText : styles.foundText,
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>
        <View style={styles.itemDetails}>
          <View style={styles.location}>
            <Ionicons name="location-outline" size={18} color="#64748B" />
            <Text style={styles.itemDetailText}>{item.location}</Text>
          </View>
          <View style={styles.location}>
            <Ionicons name="call-outline" size={18} color="#64748B" />
            <Text style={styles.itemDetailText}>{item.contact}</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.itemActions}>
          <TouchableOpacity
            style={styles.mark}
            onPress={() => handleTogleStatus(item)}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={18}
              color="#2563EB"
            />
            <Text style={styles.itemActionText}>Mark as Found</Text>
          </TouchableOpacity>
          <View style={styles.ed}>
            <TouchableOpacity
              onPress={() => openEditModal(item)}
              style={styles.edit}
            >
              <Ionicons name="create-outline" size={24} color="#64748B" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDelete(item)}
              style={styles.delete}
            >
              <Ionicons name="trash-outline" size={24} color="red" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>Campus Lost & Found</Text>
          <Text style={styles.headerText}>Live Cloud Sync via Firebase</Text>
        </View>
        <Pressable
          style={styles.postButton}
          onPress={() => {
            openCreateModal();
          }}
        >
          <Text style={styles.plus}>+</Text>
          <Text style={styles.postButtonText}>Post</Text>
        </Pressable>
      </View>
      <View style={styles.count}>
        <View style={styles.lostCount}>
          <Text style={styles.lostCountNumber}>{lostCount}</Text>
          <Text style={styles.countText}>Lost Items</Text>
        </View>
        <View style={styles.foundCount}>
          <Text style={styles.foundCountNumber}>{foundCount}</Text>
          <Text style={styles.countText}>Found Items</Text>
        </View>
      </View>
      <View style={styles.filterRow}>
        <Pressable
          onPress={() => {
            setFilter("All");
          }}
          style={[
            styles.filterButton,
            filter === "All" && styles.filterButtonActive,
          ]}
        >
          <Text
            style={[
              styles.filterText,
              filter === "All" && styles.filterTextActive,
            ]}
          >
            All
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setFilter("Lost");
          }}
          style={[
            styles.filterButton,
            filter === "Lost" && styles.filterButtonActive,
          ]}
        >
          <Text
            style={[
              styles.filterText,
              filter === "Lost" && styles.filterTextActive,
            ]}
          >
            Lost
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setFilter("Found");
          }}
          style={[
            styles.filterButton,
            filter === "Found" && styles.filterButtonActive,
          ]}
        >
          <Text
            style={[
              styles.filterText,
              filter === "Found" && styles.filterTextActive,
            ]}
          >
            Found
          </Text>
        </Pressable>
      </View>
      <FlatList
        data={filteredItems}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
      />
      <Modal
        animationType="slide"
        transparent
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? "Edit Notice" : "Post New Notice"}
              </Text>
              <Pressable onPress={() => setModalVisible(false)} hitSlop={10}>
                <Ionicons name="close" size={26} color="#475569" />
              </Pressable>
            </View>

            <Text style={styles.label}>Status</Text>
            <View style={styles.statusRow}>
              <Pressable
                onPress={() => setStatus("Lost")}
                style={[
                  styles.statusButton,
                  status === "Lost" && styles.statusButtonLost,
                ]}
              >
                <Text
                  style={[
                    styles.statusButtonText,
                    status === "Lost" && styles.statusButtonTextActive,
                  ]}
                >
                  Lost
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setStatus("Found")}
                style={[
                  styles.statusButton,
                  status === "Found" && styles.statusButtonFound,
                ]}
              >
                <Text
                  style={[
                    styles.statusButtonText,
                    status === "Found" && styles.statusButtonTextActive,
                  ]}
                >
                  Found
                </Text>
              </Pressable>
            </View>

            <Text style={styles.label}>Item Name</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Ex: Laptop cover"
              placeholderTextColor="#94A3B8"
            />

            <Text style={styles.label}>Location</Text>
            <TextInput
              style={styles.input}
              value={location}
              onChangeText={setLocation}
              placeholder="Ex: Base canteen"
              placeholderTextColor="#94A3B8"
            />

            <Text style={styles.label}>Contact Number</Text>
            <TextInput
              style={styles.input}
              value={contact}
              onChangeText={setContact}
              placeholder="Ex: 0710000000"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
            />

            <Pressable
              onPress={handleSave}
              disabled={submitting}
              style={[
                styles.publishButton,
                submitting && styles.publishButtonDisabled,
              ]}
            >
              <Text style={styles.publishButtonText}>
                {submitting ? "Saving..." : "Publish to Cloud"}
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      <Modal
        animationType="slide"
        transparent
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? "Edit Notice" : "Post New Notice"}
              </Text>
              <Pressable onPress={() => setModalVisible(false)} hitSlop={10}>
                <Ionicons name="close" size={26} color="#475569" />
              </Pressable>
            </View>

            <Text style={styles.label}>Status</Text>
            <View style={styles.statusRow}>
              <Pressable
                onPress={() => setStatus("Lost")}
                style={[
                  styles.statusButton,
                  status === "Lost" && styles.statusButtonLost,
                ]}
              >
                <Text
                  style={[
                    styles.statusButtonText,
                    status === "Lost" && styles.statusButtonTextActive,
                  ]}
                >
                  Lost
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setStatus("Found")}
                style={[
                  styles.statusButton,
                  status === "Found" && styles.statusButtonFound,
                ]}
              >
                <Text
                  style={[
                    styles.statusButtonText,
                    status === "Found" && styles.statusButtonTextActive,
                  ]}
                >
                  Found
                </Text>
              </Pressable>
            </View>

            <Text style={styles.label}>Item Name</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Ex: Laptop cover"
              placeholderTextColor="#94A3B8"
            />

            <Text style={styles.label}>Location</Text>
            <TextInput
              style={styles.input}
              value={location}
              onChangeText={setLocation}
              placeholder="Ex: Base canteen"
              placeholderTextColor="#94A3B8"
            />

            <Text style={styles.label}>Contact Number</Text>
            <TextInput
              style={styles.input}
              value={contact}
              onChangeText={setContact}
              placeholder="Ex: 0710000000"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
            />

            <Pressable
              onPress={handleSave}
              disabled={submitting}
              style={[
                styles.publishButton,
                submitting && styles.publishButtonDisabled,
              ]}
            >
              <Text style={styles.publishButtonText}>
                {submitting ? "Saving..." : "Publish to Cloud"}
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  itemContainer: {
    marginVertical: 10,
    padding: 16,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  itemInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: 40,
  },
  itemTitleContainer: {
    width: "70%",
    alignItems: "flex-start",
    justifyContent: "center",
    marginLeft: 10,
  },
  itemTitle: {
    fontSize: 20,
    fontWeight: 700,
    color: "#0F172A",
  },
  itemStatusContainer: {
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    width: "20%",
    height: 30,
    marginRight: 10,
  },
  itemStatus: {
    fontSize: 16,
    fontWeight: 700,
  },
  lost: {
    color: "red",
    backgroundColor: "rgba(220, 38, 38, 0.3)",
  },
  found: {
    color: "green",
    backgroundColor: "rgba(22, 163, 74, 0.3)",
  },
  lostText: {
    color: "red",
  },
  foundText: {
    color: "green",
  },
  itemDetails: {
    marginVertical: 15,
    marginLeft: 15,
  },
  location: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  itemDetailText: {
    fontSize: 15,
    color: "#475569",
  },
  divider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    marginVertical: 14,
  },
  ed: {
    flexDirection: "row",
    gap: 6,
  },
  mark: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(37, 99, 235, 0.08)",
    borderRadius: 6,
    height: 40,
    width: 150,
    justifyContent: "center",
  },
  itemActions: {
    alignItems: "center",
    justifyContent: "space-between",
    flexDirection: "row",
  },
  itemActionText: {
    color: "#2563EB",
    fontWeight: 700,
  },
  edit: {
    backgroundColor: "#e0e0e0",
    justifyContent: "center",
    alignItems: "center",
    height: 50,
    width: 50,
    borderRadius: 10,
  },
  delete: {
    backgroundColor: "rgba(220, 38, 38, 0.18)",
    justifyContent: "center",
    alignItems: "center",
    height: 50,
    width: 50,
    borderRadius: 10,
  },
  container: {
    margin: 10,
    marginTop: 30,
  },
  headerContainer: {
    justifyContent: "space-between",
    flexDirection: "row",
    alignItems: "center",
  },
  headerTextContainer: {
    display: "flex",
    flexDirection: "column",
  },
  headerTitle: {
    fontWeight: 700,
    fontSize: 18,
  },
  headerText: {
    color: "gray",
    fontSize: 11,
  },
  postButton: {
    flexDirection: "row",
    justifyContent: "center",
    width: "25%",
    height: 45,
    backgroundColor: "blue",
    borderRadius: 10,
    alignItems: "center",
    gap: 5,
  },
  plus: {
    fontSize: 35,
    color: "white",
    fontWeight: 300,
    lineHeight: 35,
  },
  postButtonText: {
    color: "white",
    fontWeight: 600,
  },
  count: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 15,
  },
  lostCount: {
    width: "48%",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    height: 75,
    backgroundColor: "rgba(220, 38, 38, 0.12)",
  },
  lostCountNumber: {
    fontWeight: 700,
    fontSize: 24,
    color: "red",
  },
  countText: {
    color: "#5c5c5c",
    fontWeight: 700,
  },
  foundCount: {
    width: "48%",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    height: 75,
    backgroundColor: "rgba(22, 163, 74, 0.12)",
  },
  foundCountNumber: {
    fontWeight: 700,
    fontSize: 24,
    color: "green",
  },
  filterRow: {
    flexDirection: "row",
    gap: 5,
  },
  filterButton: {
    borderRadius: 15,
    backgroundColor: "#e0e0e0",
    height: 35,
    justifyContent: "center",
    alignItems: "center",
  },
  filterButtonActive: {
    backgroundColor: "black",
  },
  filterText: {
    fontWeight: 700,
    color: "gray",
    marginHorizontal: 15,
  },
  filterTextActive: {
    color: "#fff",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15, 23, 42, 0.5)",
  },
  modalSheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 700,
    color: "#0F172A",
  },
  label: {
    fontSize: 13,
    fontWeight: 600,
    color: "#1E293B",
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  statusButton: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  statusButtonLost: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },
  statusButtonFound: {
    backgroundColor: "#16A34A",
    borderColor: "#16A34A",
  },
  statusButtonText: {
    fontWeight: 600,
    color: "#334155",
  },
  statusButtonTextActive: {
    color: "#fff",
  },
  input: {
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 14,
    fontSize: 15,
    color: "#0F172A",
    marginBottom: 16,
  },
  publishButton: {
    height: 52,
    borderRadius: 12,
    backgroundColor: "#2563EB",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 4,
  },
  publishButtonDisabled: {
    opacity: 0.6,
  },
  publishButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: 700,
  },
});
