import assert from 'node:assert';

// Mock types to replace @google/genai dependencies
type MockCandidate = {
  content?: { parts?: Array<{ text?: string }> };
  logprobsResult?: {
    chosenCandidates?: Array<{ token?: string; logProbability?: number }>;
  };
};
type MockResponse = { candidates?: MockCandidate[] };

const ACTIVE_TAB_SCHEMA_FALLBACK = {
  status: 'fallback',
  data: {
    currentDiagnoses: [],
    medications: [],
    alerts: ['Confidence threshold not met. Manual review required.'],
  },
};

export function handlePredictResponse(response: MockResponse, activeTabSchema = 'default') {
  try {
    void activeTabSchema;
    const candidates = response.candidates;
    if (!candidates || candidates.length === 0 || !candidates[0].logprobsResult) {
      throw new Error('Logprobs block is missing or undefined');
    }

    const chosenCandidates = candidates[0].logprobsResult.chosenCandidates;
    if (!chosenCandidates || chosenCandidates.length === 0) {
      throw new Error('Logprobs block is missing chosen candidates');
    }

    let totalProb = 0;
    for (const token of chosenCandidates) {
      if (token.logProbability === undefined || token.logProbability === null) {
        throw new Error('Missing log probability on token');
      }
      totalProb += Math.exp(token.logProbability);
    }

    const averageConfidence = totalProb / chosenCandidates.length;

    if (averageConfidence >= 0.85) {
      const text = candidates[0].content?.parts?.[0]?.text || '{}';
      return {
        status: 200,
        body: JSON.parse(text),
      };
    }

    console.warn(`[WARN] Confidence threshold failed. Average Confidence: ${(averageConfidence * 100).toFixed(2)}%. Discarding token buffer.`);
    return {
      status: 200,
      body: ACTIVE_TAB_SCHEMA_FALLBACK,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[ERROR] Logprob malfunction caught: ${message}. Output blocked.`);
    return {
      status: 200,
      body: ACTIVE_TAB_SCHEMA_FALLBACK,
    };
  }
}

async function runTests() {
  console.log('Running Log-Probability Threshold Checker tests...\n');

  const highCertaintyPayload: MockResponse = {
    candidates: [{
      content: { parts: [{ text: JSON.stringify({ currentDiagnoses: ['Hypertension'] }) }] },
      logprobsResult: {
        chosenCandidates: [
          { token: 'current', logProbability: Math.log(0.95) },
          { token: 'Diagnoses', logProbability: Math.log(0.93) },
        ],
      },
    }],
  };

  const res1 = handlePredictResponse(highCertaintyPayload);
  assert.deepStrictEqual(res1.body, { currentDiagnoses: ['Hypertension'] }, 'High certainty should return valid JSON');

  const subThresholdPayload: MockResponse = {
    candidates: [{
      content: { parts: [{ text: JSON.stringify({ currentDiagnoses: ['Atypical Condition'] }) }] },
      logprobsResult: {
        chosenCandidates: [
          { token: 'Atypical', logProbability: Math.log(0.70) },
          { token: 'Condition', logProbability: Math.log(0.86) },
        ],
      },
    }],
  };

  const res2 = handlePredictResponse(subThresholdPayload);
  assert.deepStrictEqual(res2.body, ACTIVE_TAB_SCHEMA_FALLBACK, 'Sub-threshold should return adapted JSON fallback');

  const nullMalfunctionPayload: MockResponse = {
    candidates: [{
      content: { parts: [{ text: JSON.stringify({ currentDiagnoses: ['Condition'] }) }] },
    }],
  };

  const res3 = handlePredictResponse(nullMalfunctionPayload);
  assert.deepStrictEqual(res3.body, ACTIVE_TAB_SCHEMA_FALLBACK, 'Null malfunction should block output and return safety fallback');

  console.log('All logprob tests passed successfully.');
}

runTests().catch(console.error);
