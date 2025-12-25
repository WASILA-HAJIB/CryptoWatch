import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Alert,
  TextInput
} from 'react-native';

import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// --- TYPES ---
interface User {
  id: number;
  name: string;
  email: string;
}

const FAVORITES_KEY = '@my_favorites_ids';

export default function Index() {
  // --- ÉTATS ---
  const [users, setUsers] = useState<User[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showFavOnly, setShowFavOnly] = useState<boolean>(false);

  const [newName, setNewName] = useState<string>('');
  const [newEmail, setNewEmail] = useState<string>('');

  // --- CYCLE DE VIE ---
  useEffect(() => {
    loadData();
  }, []);

  // --- CHARGEMENT DES DONNÉES ---
  const loadData = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get<User[]>('https://jsonplaceholder.typicode.com/users');
      setUsers(response.data);

      const storedFavs = await AsyncStorage.getItem(FAVORITES_KEY);
      if (storedFavs) {
        setFavorites(JSON.parse(storedFavs) as number[]);
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de charger les données');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  // --- FAVORIS ---
  const toggleFavorite = async (userId: number) => {
    try {
      const newFavorites = favorites.includes(userId)
        ? favorites.filter((id) => id !== userId)
        : [...favorites, userId];

      setFavorites(newFavorites);
      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(newFavorites));
    } catch (error) {
      console.error('Erreur de sauvegarde', error);
    }
  };

  const clearAll = async () => {
    try {
      await AsyncStorage.removeItem(FAVORITES_KEY);
      setFavorites([]);
      Alert.alert('Succès', 'Favoris supprimés');
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de supprimer');
    }
  };

  // --- AJOUT UTILISATEUR ---
  const addUser = async () => {
    if (!newName.trim() || !newEmail.trim()) {
      Alert.alert('Erreur', 'Champs obligatoires');
      return;
    }

    const newId = users.length > 0 ? Math.max(...users.map((u) => u.id)) + 1 : 1;

    const newUser: User = {
      id: newId,
      name: newName.trim(),
      email: newEmail.trim()
    };

    setUsers((prevUsers) => [...prevUsers, newUser]);
    setNewName('');
    setNewEmail('');

    try {
      await axios.post('https://jsonplaceholder.typicode.com/users', newUser);
    } catch (error) {
      console.warn('POST simulé échoué (normal avec JSONPlaceholder)', error);
    }
  };

  // --- FILTRAGE ---
  const displayedUsers = showFavOnly
    ? users.filter((u) => favorites.includes(u.id))
    : users;

  // --- RENDU ITEM ---
  const renderItem = ({ item }: { item: User }) => {
    const isFav = favorites.includes(item.id);
    return (
      <View style={styles.card}>
        <View>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.email}>{item.email}</Text>
        </View>
        <TouchableOpacity
          onPress={() => toggleFavorite(item.id)}
          style={[styles.favButton, isFav ? styles.favActive : styles.favInactive]}
        >
          <Text style={styles.favText}>{isFav ? '★' : '☆'}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  // --- UI ---
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>CryptoWatch</Text>

      {/* Formulaire d'ajout */}
      <TextInput
        placeholder="Nom"
        style={styles.input}
        value={newName}
        onChangeText={setNewName}
      />
      <TextInput
        placeholder="Email"
        style={styles.input}
        value={newEmail}
        onChangeText={setNewEmail}
        keyboardType="email-address"
      />
      <TouchableOpacity style={styles.addBtn} onPress={addUser}>
        <Text style={styles.btnText}>Ajouter utilisateur</Text>
      </TouchableOpacity>

      {/* Boutons Filtrage & Sécurité */}
      <TouchableOpacity
        style={styles.filterBtn}
        onPress={() => setShowFavOnly(!showFavOnly)}
      >
        <Text style={styles.btnText}>
          {showFavOnly ? 'Afficher tout' : 'Afficher favoris'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.clearBtn} onPress={clearAll}>
        <Text style={styles.btnText}>Effacer tout</Text>
      </TouchableOpacity>

      {/* Liste */}
      {isLoading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#0000ff" />
          <Text>Chargement des contacts...</Text>
        </View>
      ) : (
        <FlatList
          data={displayedUsers}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
        />
      )}
    </SafeAreaView>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', paddingTop: 40, paddingHorizontal: 16 },
  header: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { paddingBottom: 20 },
  card: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4
  },
  name: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  email: { fontSize: 14, color: '#666', marginTop: 4 },
  favButton: { padding: 10, borderRadius: 20 },
  favActive: { backgroundColor: '#fff3cd' },
  favInactive: { backgroundColor: '#f0f0f0' },
  favText: { fontSize: 24, color: '#f1c40f' },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 8,
    marginVertical: 5,
    borderRadius: 5,
    backgroundColor: '#fff'
  },
  addBtn: { backgroundColor: '#00b894', padding: 10, marginVertical: 5, borderRadius: 5 },
  filterBtn: { backgroundColor: '#0984e3', padding: 10, marginTop: 10, borderRadius: 5 },
  clearBtn: { backgroundColor: '#d63031', padding: 10, marginTop: 5, borderRadius: 5 },
  btnText: { color: 'white', textAlign: 'center', fontWeight: '600' }
});
