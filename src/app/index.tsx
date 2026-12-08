import React, {useEffect, useState, useMemo} from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {SafeAreaProvider} from "react-native-safe-area-context";
import {Ionicons} from "@expo/vector-icons";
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
    const [loading,setLoading] = useState<boolean>(true);
    const [filter, setFilter] = useState<FilterOptions>("All");

    const [modalVisible,setModalVisible] = useState<boolean>(false);
    const[editingId,setEditingId] = useState<string | null>(null);
    const[title,setTitle] = useState<string>("");
    const[location,setLocation] = useState<string>("");
    const[contact,setContact] = useState<string>("");
    const[status,setStatus] = useState<ItemStatus>("Lost");
    const[submitting,setSubmitting] = useState<boolean>(false);

    useEffect(() => {
      const unsubscribe = subscribeToItems(
        (data) => {
          setItems(data);
          setLoading(false);
        },
        (error) => {
          console.error("Firestore Listener error:", error);
          Alert.alert("Connection Error", "Could not sync with Frebase.");
          setLoading(false);
        }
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
      if(!title.trim() || !location.trim() || !contact.trim()) {
        Alert.alert("Missing Fileds", "Please fill in all fields before saving.");
        return;
      }
    }

    try {
      setSubmitting(true);
      if(editingId) {
        await updateItem(editingId, {title, location, contact, status});
      } else {
        await addItem({title, location, contact, status});
      }
      setModalVisible(false);
    } catch (error) {
      console.error("Save Error:", error);
      Alert.alert("Error", "Failed to save item to Firebase.");
    } finally {
      setSubmitting(false);
    }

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
        ]
      );
    };

    const renderItem = ({ item }: { item: LostFoundItem }) => {
      const isLost = item.status === "Lost";

      return (
        <View style={styles.itemContainer}>
          <View style={styles.itemInfo}>
            <Text style={styles.itemTitle}>{item.title}</Text>
            <View style={styles.itemStatusContainer}>
              <Text style={[styles.itemStatus, isLost ? styles.lost : styles.found]}>
                {item.status}
              </Text>
            </View>
          </View>
          <View style={styles.itemDetails}>
            <Text style={styles.itemDetailText}>Location: {item.location}</Text>
            <Text style={styles.itemDetailText}>Contact: {item.contact}</Text>
          </View>
          <hr style={styles.divider} />
          <View style={styles.itemActions}>
            <TouchableOpacity onPress={() => handleTogleStatus(item)}>
              <Text style={styles.itemActionText}>
                Mark as Found
            <TouchableOpacity onPress={() => openEditModal(item)}>
              <Text style={styles.itemActionText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(item)}>
              <Text style={styles.itemActionText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      );

};
