import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '../../utils/apiClient';
import type { Country, State, City, Village } from '../../types/index';

interface LocationState {
  countries: Country[];
  states: State[];
  cities: City[];
  villages: Village[];
  loading: boolean;
  error: string | null;
}

const initialState: LocationState = {
  countries: [],
  states: [],
  cities: [],
  villages: [],
  loading: false,
  error: null,
};

// Country Thunks
export const fetchCountries = createAsyncThunk(
  'location/fetchCountries',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.getCountries();
      return (response.data as Country[]) || [];
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch countries'
      );
    }
  }
);

export const createCountry = createAsyncThunk(
  'location/createCountry',
  async (
    { name, code }: { name: string; code: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.createCountry(name, code);
      return response.data as Country;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to create country'
      );
    }
  }
);

export const updateCountry = createAsyncThunk(
  'location/updateCountry',
  async (
    { countryId, updates }: { countryId: number | string; updates: { name?: string; code?: string } },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.updateCountry(countryId, updates);
      return response.data as Country;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to update country'
      );
    }
  }
);

export const deleteCountry = createAsyncThunk(
  'location/deleteCountry',
  async (countryId: number | string, { rejectWithValue }) => {
    try {
      await apiClient.deleteCountry(countryId);
      return countryId;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to delete country'
      );
    }
  }
);

// State Thunks
export const fetchStatesByCountry = createAsyncThunk(
  'location/fetchStatesByCountry',
  async (countryId: number | string, { rejectWithValue }) => {
    try {
      const response = await apiClient.getStates(countryId);
      return (response.data as State[]) || [];
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch states'
      );
    }
  }
);

export const createState = createAsyncThunk(
  'location/createState',
  async (
    { name, countryId }: { name: string; countryId: number | string },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.createState(name, countryId);
      return response.data as State;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to create state'
      );
    }
  }
);

export const updateState = createAsyncThunk(
  'location/updateState',
  async (
    { stateId, updates }: { stateId: number | string; updates: { name?: string } },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.updateState(stateId, updates);
      return response.data as State;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to update state'
      );
    }
  }
);

export const deleteState = createAsyncThunk(
  'location/deleteState',
  async (stateId: number | string, { rejectWithValue }) => {
    try {
      await apiClient.deleteState(stateId);
      return stateId;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to delete state'
      );
    }
  }
);

// City Thunks
export const fetchCitiesByState = createAsyncThunk(
  'location/fetchCitiesByState',
  async (stateId: number | string, { rejectWithValue }) => {
    try {
      const response = await apiClient.getCities(stateId);
      return (response.data as City[]) || [];
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch cities'
      );
    }
  }
);

export const createCity = createAsyncThunk(
  'location/createCity',
  async (
    { name, stateId }: { name: string; stateId: number | string },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.createCity(name, stateId);
      return response.data as City;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to create city'
      );
    }
  }
);

export const updateCity = createAsyncThunk(
  'location/updateCity',
  async (
    { cityId, updates }: { cityId: number | string; updates: { name?: string } },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.updateCity(cityId, updates);
      return response.data as City;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to update city'
      );
    }
  }
);

export const deleteCity = createAsyncThunk(
  'location/deleteCity',
  async (cityId: number | string, { rejectWithValue }) => {
    try {
      await apiClient.deleteCity(cityId);
      return cityId;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to delete city'
      );
    }
  }
);

// Village Thunks
export const fetchVillagesByCity = createAsyncThunk(
  'location/fetchVillagesByCity',
  async (cityId: number | string, { rejectWithValue }) => {
    try {
      const response = await apiClient.getVillages(cityId);
      return (response.data as Village[]) || [];
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to fetch villages'
      );
    }
  }
);

export const createVillage = createAsyncThunk(
  'location/createVillage',
  async (
    { name, cityId }: { name: string; cityId: number | string },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.createVillage(name, cityId);
      return response.data as Village;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to create village'
      );
    }
  }
);

export const updateVillage = createAsyncThunk(
  'location/updateVillage',
  async (
    { villageId, updates }: { villageId: number | string; updates: { name?: string } },
    { rejectWithValue }
  ) => {
    try {
      const response = await apiClient.updateVillage(villageId, updates);
      return response.data as Village;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to update village'
      );
    }
  }
);

export const deleteVillage = createAsyncThunk(
  'location/deleteVillage',
  async (villageId: number | string, { rejectWithValue }) => {
    try {
      await apiClient.deleteVillage(villageId);
      return villageId;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to delete village'
      );
    }
  }
);

const locationSlice = createSlice({
  name: 'location',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch Countries
    builder
      .addCase(fetchCountries.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCountries.fulfilled, (state, action) => {
        state.loading = false;
        state.countries = action.payload;
      })
      .addCase(fetchCountries.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Fetch States By Country
    builder
      .addCase(fetchStatesByCountry.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStatesByCountry.fulfilled, (state, action) => {
        state.loading = false;
        state.states = action.payload;
      })
      .addCase(fetchStatesByCountry.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Fetch Cities By State
    builder
      .addCase(fetchCitiesByState.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCitiesByState.fulfilled, (state, action) => {
        state.loading = false;
        state.cities = action.payload;
      })
      .addCase(fetchCitiesByState.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Fetch Villages By City
    builder
      .addCase(fetchVillagesByCity.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVillagesByCity.fulfilled, (state, action) => {
        state.loading = false;
        state.villages = action.payload;
      })
      .addCase(fetchVillagesByCity.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Create Country
    builder
      .addCase(createCountry.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createCountry.fulfilled, (state, action) => {
        state.loading = false;
        state.countries.push(action.payload);
      })
      .addCase(createCountry.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Update Country
    builder
      .addCase(updateCountry.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateCountry.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.countries.findIndex((c) => c.id === action.payload.id);
        if (index !== -1) {
          state.countries[index] = action.payload;
        }
      })
      .addCase(updateCountry.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Delete Country
    builder
      .addCase(deleteCountry.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteCountry.fulfilled, (state, action) => {
        state.loading = false;
        state.countries = state.countries.filter((c) => c.id !== action.payload);
      })
      .addCase(deleteCountry.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Create State
    builder
      .addCase(createState.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createState.fulfilled, (state, action) => {
        state.loading = false;
        state.states.push(action.payload);
      })
      .addCase(createState.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Update State
    builder
      .addCase(updateState.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateState.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.states.findIndex((s) => s.id === action.payload.id);
        if (index !== -1) {
          state.states[index] = action.payload;
        }
      })
      .addCase(updateState.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Delete State
    builder
      .addCase(deleteState.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteState.fulfilled, (state, action) => {
        state.loading = false;
        state.states = state.states.filter((s) => s.id !== action.payload);
      })
      .addCase(deleteState.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Create City
    builder
      .addCase(createCity.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createCity.fulfilled, (state, action) => {
        state.loading = false;
        state.cities.push(action.payload);
      })
      .addCase(createCity.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Update City
    builder
      .addCase(updateCity.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateCity.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.cities.findIndex((c) => c.id === action.payload.id);
        if (index !== -1) {
          state.cities[index] = action.payload;
        }
      })
      .addCase(updateCity.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Delete City
    builder
      .addCase(deleteCity.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteCity.fulfilled, (state, action) => {
        state.loading = false;
        state.cities = state.cities.filter((c) => c.id !== action.payload);
      })
      .addCase(deleteCity.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Create Village
    builder
      .addCase(createVillage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createVillage.fulfilled, (state, action) => {
        state.loading = false;
        state.villages.push(action.payload);
      })
      .addCase(createVillage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Update Village
    builder
      .addCase(updateVillage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateVillage.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.villages.findIndex((v) => v.id === action.payload.id);
        if (index !== -1) {
          state.villages[index] = action.payload;
        }
      })
      .addCase(updateVillage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Delete Village
    builder
      .addCase(deleteVillage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteVillage.fulfilled, (state, action) => {
        state.loading = false;
        state.villages = state.villages.filter((v) => v.id !== action.payload);
      })
      .addCase(deleteVillage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError } = locationSlice.actions;
export default locationSlice.reducer;
